# python pasang-artikel.py <folder png> <awalan>  -> public/artikel-img/<slug>.webp
import os, sys
from PIL import Image
out = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "public", "artikel-img"); os.makedirs(out, exist_ok=True)
for i, s in enumerate(["cara-cek-user-id", "gabung-paket-diamond", "ciri-penipuan-topup", "pesanan-belum-masuk", "bayar-qris-satu-hp", "cara-hitung-winrate"], 1):
    Image.open(os.path.join(sys.argv[1], f"{sys.argv[2]}{i}.png")).convert("RGB").save(os.path.join(out, s + ".webp"), quality=84, method=6)
    print(s, os.path.getsize(os.path.join(out, s + ".webp")) // 1024, "KB")
