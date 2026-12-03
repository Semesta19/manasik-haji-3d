export default async function handler(req, res) {
    // Pastikan hanya menerima request POST
    if (req.method !== 'POST') {
        return res.status(405).json({ error: 'Method not allowed' });
    }

    const { text } = req.body;
    // Vercel akan mengambil API Key dari Environment Variables secara rahasia
    const apiKey = process.env.GEMINI_API_KEY; 

    try {
        const response = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${apiKey}`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
                system_instruction: {
                    parts: [{ text: "Kamu adalah AI Mutawwif, asisten interaktif untuk membantu guru PAI menjawab pertanyaan siswa tentang haji. Jawab maksimal 3 kalimat, gunakan bahasa Indonesia yang santun, akurat secara fiqih Islam, dan mudah dipahami siswa." }]
                },
                contents: [{ role: "user", parts: [{ text: text }] }]
            })
        });
        
        const data = await response.json();
        res.status(200).json(data);
    } catch (error) {
        res.status(500).json({ error: 'Terjadi kesalahan koneksi ke Gemini' });
    }
}