import fs from 'fs';
import path from 'path';

export default async function handler(req, res) {
    if (req.method !== 'POST') {
        return res.status(405).json({ error: 'Method not allowed' });
    }

    const { text } = req.body;
    // Mengambil API Key Netra dari Vercel Environment Variables
    const apiKey = process.env.NETRA_API_KEY; 

    // Membaca isi buku Kemenag dari file kemenag.txt
    let bukuKemenag = "";
    try {
        const filePath = path.join(process.cwd(), 'api', 'kemenag.txt');
        bukuKemenag = fs.readFileSync(filePath, 'utf8');
    } catch (error) {
        console.error("Gagal membaca buku Kemenag:", error);
    }

    try {
        // Menggunakan Base URL Netra Runtime
        const response = await fetch('https://api.netraruntime.com/v1/chat/completions', {
            method: 'POST',
            headers: { 
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${apiKey}`
            },
            body: JSON.stringify({
                model: "deepseek/deepseek-v4.1-flash",
                messages: [
                    { 
                        role: "system", 
                        content: `Kamu adalah AI Mutawwif, asisten interaktif untuk membantu guru PAI menjawab pertanyaan siswa tentang haji. Jawab maksimal 3 kalimat, gunakan bahasa Indonesia yang santun dan mudah dipahami siswa.\n\nPENTING: Kamu WAJIB menjawab HANYA berdasarkan referensi Buku Panduan Resmi Kemenag berikut ini. Jangan pernah mengarang hukum fiqih di luar teks ini:\n\n${bukuKemenag}` 
                    },
                    { 
                        role: "user", 
                        content: text 
                    }
                ],
                max_tokens: 300 // Dibatasi agar hemat saldo $10 sesuai saran Netra
            })
        });
        
        const data = await response.json();
        
        // Format balasan OpenAI/Netra berbeda dengan Gemini
        const aiText = data.choices[0].message.content;
        
        res.status(200).json({ candidates: [{ content: { parts: [{ text: aiText }] } }] });
    } catch (error) {
        res.status(500).json({ error: 'Terjadi kesalahan koneksi ke Netra Runtime' });
    }
}