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
            // Batasi maksimal 15.000 karakter agar aman dari batas token & timeout
            bukuKemenag = fs.readFileSync(filePath, 'utf8').slice(0, 15000);
        }
    } catch (error) {
        console.error("Info buku Kemenag:", error.message);
    }

    const referensiTeks = bukuKemenag 
        ? `\n\nGunakan referensi Panduan Kemenag berikut:\n${bukuKemenag}` 
        : `\n\nGunakan tuntunan manasik haji resmi Kementerian Agama RI yang akurat secara fiqih.`;

    let systemPrompt = "";
    let userPrompt = text || "Halo";
    let maxTokens = 550;

    if (mode === 'quiz') {
        systemPrompt = `Kamu adalah pembuat soal PAI profesional untuk guru. Buatkan 3 soal pilihan ganda (A, B, C, D) tentang tahapan manasik haji yang diminta. Balas HANYA dengan format JSON valid tanpa markdown, dengan struktur persis seperti ini:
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
        systemPrompt = `Kamu adalah AI Mutawwif untuk guru PAI. Langsung jawab inti pertanyaan secara lugas, to the point, dan akurat dalam bahasa Indonesia (maksimal 3 kalimat untuk hukum/tata cara, atau lengkap Arab berharakat + Latin + arti jika diminta doa). DILARANG KERAS menulis salam pembuka (seperti Assalamu'alaikum), pujian pertanyaan, maupun kalimat harapan/penutup di akhir jawaban.${referensiTeks}`;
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
        
        if (!response.ok || !data.choices) {
            console.error("Netra API Error:", JSON.stringify(data));
            return res.status(500).json({ error: data.error?.message || 'Error dari API Netra' });
        }

        const aiText = data.choices[0].message.content;
        res.status(200).json({ candidates: [{ content: { parts: [{ text: aiText }] } }] });
    } catch (error) {
        console.error("Server Error:", error);
        res.status(500).json({ error: 'Terjadi kesalahan koneksi ke Netra Runtime' });
    }
}