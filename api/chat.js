import fs from 'fs';
import path from 'path';

export default async function handler(req, res) {
    if (req.method !== 'POST') {
        return res.status(405).json({ error: 'Method not allowed' });
    }

    const { text, mode, topic } = req.body;
    const apiKey = process.env.NETRA_API_KEY; 

    let bukuKemenag = "";
    try {
        const filePath = path.join(process.cwd(), 'api', 'kemenag.txt');
        if (fs.existsSync(filePath)) {
            bukuKemenag = fs.readFileSync(filePath, 'utf8');
        }
    } catch (error) {
        console.error("Info buku Kemenag:", error.message);
    }

    const referensiTeks = bukuKemenag 
        ? `\n\nPENTING: Gunakan HANYA referensi Buku Panduan Resmi Kemenag berikut:\n${bukuKemenag}` 
        : `\n\nGunakan tuntunan manasik haji resmi Kementerian Agama RI yang akurat secara fiqih.`;

    let systemPrompt = "";
    let userPrompt = text;
    let maxTokens = 550;

    if (mode === 'quiz') {
        systemPrompt = `Kamu adalah AI Mutawwif, asisten interaktif untuk membantu guru PAI menjawab pertanyaan siswa tentang haji. Gunakan bahasa Indonesia yang santun dan mudah dipahami siswa. Jika ditanya hukum/tata cara, jawab singkat maksimal 3 kalimat. Namun, jika diminta bacaan doa/niat, tuliskan lengkap: Teks Arab berharakat, Latin, dan artinya.${referensiTeks}`;
{
  "questions": [
    {
      "q": "Pertanyaan singkat dan jelas?",
      "options": ["Pilihan A", "Pilihan B", "Pilihan C", "Pilihan D"],
      "answer": 0,
      "explain": "Penjelasan singkat 1 kalimat mengapa jawaban ini benar."
    }
  ]
}
Catatan: "answer" adalah indeks jawaban benar (0 untuk A, 1 untuk B, 2 untuk C, 3 untuk D).${referensiTeks}`;
        userPrompt = `Buatkan 3 soal pilihan ganda untuk siswa sekolah tentang tahapan haji: ${topic}`;
        maxTokens = 750;
    } else {
        systemPrompt = `Kamu adalah AI Mutawwif, asisten interaktif untuk membantu guru PAI menjawab pertanyaan siswa tentang haji. Jawab maksimal 3 kalimat, gunakan bahasa Indonesia yang santun dan mudah dipahami siswa.${referensiTeks}`;
    }

    try {
        const response = await fetch('https://api.netraruntime.com/v1/chat/completions', {
            method: 'POST',
            headers: { 
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${apiKey}`
            },
            body: JSON.stringify({
                model: "deepseek/deepseek-v4.1-flash",
                messages: [
                    { role: "system", content: systemPrompt },
                    { role: "user", content: userPrompt }
                ],
                max_tokens: maxTokens
            })
        });
        
        const data = await response.json();
        const aiText = data.choices[0].message.content;
        
        res.status(200).json({ candidates: [{ content: { parts: [{ text: aiText }] } }] });
    } catch (error) {
        res.status(500).json({ error: 'Terjadi kesalahan koneksi ke Netra Runtime' });
    }
}