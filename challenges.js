// Sequential mathematical checks. Answers are local game logic, not security credentials.
export const challenges={
 "lab-terminal":[
  {title:"I. Sinyal farkı",description:"4, 7, 10, 13 dizisinin ortak farkını bul.",sequence:"d = ?",answer:3,hint:"İkinci terimden ilk terimi çıkar."},
  {title:"II. Erişim kodu",description:"Aritmetik dizide a₁ = 4 ve d = 3. Beşinci terimi hesapla.",sequence:"a₅ = ?",answer:16,hint:"aₙ = a₁ + (n − 1)d"}
 ],
 "archive-terminal":[
  {title:"I. Çarpan analizi",description:"3, 6, 12, 24 geometrik dizisinin ortak çarpanını bul.",sequence:"r = ?",answer:2,hint:"İkinci terimi ilk terime böl."},
  {title:"II. Arşiv anahtarı",description:"a₁ = 3 ve r = 2 olan geometrik dizinin beşinci terimini hesapla.",sequence:"a₅ = ?",answer:48,hint:"aₙ = a₁ · rⁿ⁻¹"}
 ],
 "geometry-board":[
  {title:"I. Ölçüm",description:"Kenarları 6 ve 4 birim olan dikdörtgenin çevresini hesapla.",sequence:"Çevre = ?",answer:20,hint:"Çevre = 2 × (uzun kenar + kısa kenar)."},
  {title:"II. Alan doğrulaması",description:"Aynı dikdörtgenin alanını hesapla.",sequence:"Alan = ?",answer:24,hint:"Alan = 6 × 4."}
 ]
};