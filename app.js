require('dotenv').config();
const express = require('express');
const axios = require('axios');
const app = express();

const PORT = process.env.PORT || 3000;
const MY_COOKIE = process.env.PUTRARELOAD_COOKIE;
const CSRF_TOKEN = process.env.CSRF_TOKEN;

app.use(express.urlencoded({ extended: true }));
app.use(express.json());

app.get('/', (req, res) => {
    res.send(`
        <!DOCTYPE html>
        <html lang="id">
        <head>
            <meta charset="UTF-8">
            <meta name="viewport" content="width=device-width, initial-scale=1.0">
            <title>E-Wallet Inquiry Pro</title>
            <script src="https://cdn.tailwindcss.com"></script>
            <link href="https://cdnjs.cloudflare.com/ajax/libs/font-awesome/6.0.0/css/all.min.css" rel="stylesheet">
            <style>
                @import url('https://fonts.googleapis.com/css2?family=Plus+Jakarta+Sans:wght@400;600;800&display=swap');
                body { font-family: 'Plus Jakarta Sans', sans-serif; background-color: #0f172a; }
                .glass { background: rgba(30, 41, 59, 0.7); backdrop-filter: blur(12px); border: 1px solid rgba(255, 255, 255, 0.1); }
                .shimmer {
                    background: linear-gradient(90deg, #1e293b 25%, #334155 50%, #1e293b 75%);
                    background-size: 200% 100%;
                    animation: shimmer 1.5s infinite;
                }
                @keyframes shimmer { 0% { background-position: 200% 0; } 100% { background-position: -200% 0; } }
            </style>
        </head>
        <body class="text-slate-200 flex items-center justify-center min-h-screen p-4">
            <div class="glass p-8 rounded-[2.5rem] shadow-2xl w-full max-w-md transition-all duration-500">
                <div class="flex flex-col items-center mb-8">
                    <div class="bg-blue-600/20 p-4 rounded-2xl mb-4">
                        <i class="fa-solid fa-wallet text-3xl text-blue-500"></i>
                    </div>
                    <h1 class="text-2xl font-extrabold tracking-tight text-white">E-Wallet Checker</h1>
                    <p class="text-slate-400 text-xs mt-1 font-medium tracking-widest uppercase">Premium Inquiry Tool</p>
                </div>
                
                <div class="space-y-6">
                    <div class="space-y-2">
                        <label class="text-[10px] font-bold text-slate-500 ml-1 tracking-widest uppercase">Pilih Layanan</label>
                        <div class="relative">
                            <select id="walletType" class="w-full p-4 rounded-2xl bg-slate-800/50 border border-slate-700 focus:border-blue-500 outline-none appearance-none font-semibold cursor-pointer transition-all">
                                <option value="OVO">OVO CASH</option>
                                <option value="DANA">DANA BALANCE</option>
                            </select>
                            <i class="fa-solid fa-chevron-down absolute right-4 top-1/2 -translate-y-1/2 text-slate-500 pointer-events-none text-xs"></i>
                        </div>
                    </div>

                    <div class="space-y-2">
                        <label class="text-[10px] font-bold text-slate-500 ml-1 tracking-widest uppercase">Nomor Handphone</label>
                        <div class="relative">
                            <span class="absolute left-4 top-1/2 -translate-y-1/2 text-slate-500 font-bold">ID</span>
                            <input type="text" id="phone" placeholder="08xxx / 62xxx" 
                                class="w-full p-4 pl-12 rounded-2xl bg-slate-800/50 border border-slate-700 focus:border-blue-500 outline-none transition-all text-lg font-bold">
                        </div>
                    </div>

                    <button onclick="cekNomor()" id="btnCek" class="w-full bg-blue-600 hover:bg-blue-500 py-4 rounded-2xl font-extrabold text-white transition-all transform active:scale-[0.98] shadow-xl shadow-blue-600/20 flex justify-center items-center gap-2">
                        <i class="fa-solid fa-magnifying-glass" id="iconCek"></i>
                        <span id="btnText">PERIKSA SEKARANG</span>
                    </button>
                </div>

                <div id="skeleton" class="mt-8 hidden space-y-3">
                    <div class="shimmer h-4 w-24 mx-auto rounded-md"></div>
                    <div class="shimmer h-8 w-48 mx-auto rounded-md"></div>
                </div>

                <div id="hasilBox" class="mt-8 hidden p-6 rounded-[2rem] border-2 border-dashed transition-all duration-500 transform scale-95 opacity-0 text-center">
                    <p id="resStatus" class="text-[10px] font-black uppercase mb-2 tracking-widest"></p>
                    <div class="flex items-center justify-center gap-2 mb-2">
                        <h2 id="resNama" class="text-xl font-extrabold text-white"></h2>
                        <button onclick="copyName()" class="text-slate-500 hover:text-white p-1 transition-colors" title="Copy Nama">
                            <i class="fa-regular fa-copy"></i>
                        </button>
                    </div>
                    <p id="resNum" class="text-xs text-slate-500 font-medium"></p>
                </div>
            </div>

            <script>
                function copyName() {
                    const name = document.getElementById('resNama').innerText;
                    navigator.clipboard.writeText(name);
                    alert('Nama berhasil disalin!');
                }

                async function cekNomor() {
                    let inputPhone = document.getElementById('phone').value;
                    const walletType = document.getElementById('walletType').value;
                    const btn = document.getElementById('btnCek');
                    const btnText = document.getElementById('btnText');
                    const iconCek = document.getElementById('iconCek');
                    const box = document.getElementById('hasilBox');
                    const skeleton = document.getElementById('skeleton');
                    const resNama = document.getElementById('resNama');
                    const resStatus = document.getElementById('resStatus');
                    const resNum = document.getElementById('resNum');

                    if(!inputPhone) return;

                    let cleanPhone = inputPhone.replace(/\\D/g, '');
                    if (cleanPhone.startsWith('62')) cleanPhone = '0' + cleanPhone.slice(2);
                    document.getElementById('phone').value = cleanPhone;

                    btn.disabled = true;
                    btnText.innerText = "MENGECEK...";
                    iconCek.className = "fa-solid fa-circle-notch fa-spin";
                    box.classList.add('hidden');
                    skeleton.classList.remove('hidden');

                    try {
                        const response = await fetch('/api/check', {
                            method: 'POST',
                            headers: { 'Content-Type': 'application/json' },
                            body: JSON.stringify({ phone: cleanPhone, type: walletType })
                        });
                        
                        const result = await response.json();
                        skeleton.classList.add('hidden');
                        box.classList.remove('hidden');
                        
                        setTimeout(() => {
                            box.style.opacity = "1";
                            box.style.transform = "scale(1)";
                        }, 50);

                        if(result.success) {
                            box.className = "mt-8 p-6 rounded-[2rem] border-2 border-dashed border-emerald-500/50 bg-emerald-500/5 text-center";
                            resStatus.innerText = walletType + " VALID";
                            resStatus.className = "text-[10px] font-black text-emerald-500 mb-2 tracking-widest";
                            resNama.innerText = result.name;
                            resNum.innerText = cleanPhone;
                        } else {
                            box.className = "mt-8 p-6 rounded-[2rem] border-2 border-dashed border-red-500/50 bg-red-500/5 text-center";
                            resStatus.innerText = "TIDAK DITEMUKAN";
                            resStatus.className = "text-[10px] font-black text-red-500 mb-2 tracking-widest";
                            resNama.innerText = "NOMOR TIDAK TERDAFTAR";
                            resNum.innerText = cleanPhone;
                        }
                    } catch (e) {
                        alert("Sesi Error! Perbarui Cookie.");
                    } finally {
                        btn.disabled = false;
                        btnText.innerText = "PERIKSA SEKARANG";
                        iconCek.className = "fa-solid fa-magnifying-glass";
                    }
                }
            </script>
        </body>
        </html>
    `);
});

app.post('/api/check', async (req, res) => {
    const { phone, type } = req.body;
    const operators = { 'OVO': 'pgDEW', 'DANA': 'ZlOYW' };

    try {
        const response = await axios({
            method: 'post',
            url: 'https://www.putrareload.com/api/v1/prabayar/ewallet/check',
            data: { idPel: phone, operator: operators[type] },
            headers: {
                'X-CSRF-TOKEN': CSRF_TOKEN,
                'X-Requested-With': 'XMLHttpRequest',
                'Cookie': MY_COOKIE,
                'Content-Type': 'application/json',
                'User-Agent': 'Mozilla/5.0'
            }
        });

        const result = response.data;
        if (result.errors === false && result.data) {
            const dataNama = result.data.find(item => item.label.includes('name'));
            if (dataNama && dataNama.value) {
                let val = dataNama.value.toUpperCase().replace('DNID ', '');
                
                // Perbaikan syntax template literal yang menyebabkan error
                const isOnlyNumber = val === phone || val.includes("OVO " + phone) || val.includes("DANA " + phone);

                if (!isOnlyNumber) {
                    return res.json({ success: true, name: val });
                }
            }
        }
        res.json({ success: false });
    } catch (err) {
        res.status(500).json({ success: false });
    }
});

if (process.env.NODE_ENV !== 'production') {
    app.listen(PORT, () => console.log(`Server running on http://localhost:${PORT}`));
}

module.exports = app;