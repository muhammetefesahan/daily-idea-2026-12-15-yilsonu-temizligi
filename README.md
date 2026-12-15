# 🧹 Yılsonu Temizliği

![Yılsonu Temizliği bilgisayarda](ekran.png)

![Yılsonu Temizliği telefonda](ekran-telefon.png)

Aklıma bu geldi: bugün Japonya'da "temizlemek istediğim yer" etiketi konuşuluyordu. Orada yıl sonunda evin baştan aşağı temizlenmesi bir gelenek. Bizde de yeni yıl ya da bayram öncesi aynı telaş olur: kim neyi yapacak, ne zaman bitecek? Ben bunu planlayan bir araç yaptım.

Evdekilerin hafta içi ve hafta sonu günde kaç dakika ayırabileceğini, yapılacak işleri de oda oda yazıyorum. Araç işleri yukarıdan aşağıya sıraya koyuyor, kişilere bölüştürüyor ve gün gün bir plan çıkarıyor. Temizliğin hangi gün biteceğini, hedefe yetişip yetişmediğini gösteriyor.

## Ben nasıl kullanıyorum?

1. `index.html` dosyasına çift tıklıyorum; sayfa tarayıcıda açılıyor, sunucu gerekmiyor.
2. **Ne zamana kadar?** kartında başlangıç ve bitiş tarihini seçiyorum. Bitiş tarihi kendiliğinden yılın son günü geliyor.
3. **Evdekiler** kartına her kişinin adını, hafta içi ve hafta sonu günde kaç dakika temizlik yapabileceğini yazıyorum.
4. **İşler** kartında her işin odasını, adını, yüksekliğini (yukarısı, orta, aşağısı) ve kaç dakika süreceğini yazıyorum. Bir işi mutlaka biri yapacaksa "Kim" kutusundan onu seçiyorum; boş bırakırsam işi araç veriyor.
5. Sağ üstte temizliğin hangi gün biteceğini ya da kaç gün geciktiğini görüyorum.
6. **Kim ne kadar yapıyor?** kartında herkesin işlerin yüzde kaçını aldığını, vaktine göre ne kadar alması gerektiğiyle yan yana görüyorum.
7. **Gün gün plan** kartında her günün işlerini ve kime düştüğünü görüyorum. Bitirdiğim işi işaretleyince ilerleme çubuğu doluyor.
8. Yazdıklarım sadece bu tarayıcıda saklanıyor.

## Ben içeride ne yaptım?

- **Tek dosya:** `index.html` her şeyin içine gömülü olduğu tek bir dosya, çift tıklayınca açılsın diye (tarayıcılar dosyadan açılan sayfada ayrı JavaScript modül dosyasını yüklemiyor). Sayfanın iskeleti `sayfa.html`'de, stiller `style.css`'te, kod `core.mjs` ve `app.mjs`'te; `node yap.mjs` bunları birleştirip `index.html`'i üretiyor. Kaynaklardan birini değiştirirsem `node yap.mjs`'i yeniden çalıştırıyorum.
- `core.mjs` bütün planı kuruyor, `app.mjs` sadece ekranı çiziyor.
- **Toz kuralı:** toz yukarıdan aşağı düşer. Aynı odada aşağıdaki bir iş (yer, halı), o odanın daha yukarıdaki bütün işleri (tavan, avize, cam) bitmeden başlamıyor. Başka biri yapıyor olsa bile bekliyor.
- **Sıralama:** odalar listedeki sırayla, aynı odada önce yukarısı, sonra orta, en son aşağısı.
- **Bölüştürme:** her işi sırayla, onu en erken bitirebilecek kişiye veriyorum. Eşitlik olursa o ana kadar daha az iş almış kişiye. Bir iş günler arasında bölünmüyor; bir kişinin o günkü vakti yetmiyorsa iş ertesi güne kayıyor.
- **Adil pay:** her kişinin başlangıçtan hedefe kadar ayırabileceği toplam süreyi hesaplıyorum. Bunun herkesin toplamına oranı, o kişiye "vaktine göre düşen pay".

## Ben neyi sınadım?

Ben `node test.mjs` komutunu çalıştırdım. **10 kontrol** geçti.

- **Tarihler:** yıl dönümünde gün ekleme (30 Aralık + 3 = 2 Ocak), hafta sonu tanıma, olmayan tarih (30 Şubat) reddi.
- **Sıralama:** odalar karışık yazılsa da oda sırası korunuyor; oda içinde yukarıdan aşağı diziliyor.
- **Tek kişi:** günde 60 dakikası olan biri 40, 30 ve 20 dakikalık işleri yapıyor. İlk gün 40; 30 sığmadığı için ertesi gün; 20 de onun arkasına.
- **Toz kuralı:** iki kişi varken bile yer silme, tavan bitmeden başlamıyor.
- **Sığmayan iş:** kimsenin bir günde ayıramayacağı kadar uzun iş ayrı listeleniyor ve nedeni söyleniyor.
- **Gecikme:** hafta sonu hiç vakti olmayan biri için son iş 8 Ocak Cuma'ya kayıyor ve araç kaç gün geciktiğini söylüyor.
- **Örnek ev:** 20 iş, toplam 9 sa 25 dk; gardırobu ayıklamak zorunlu olarak "Ben"de; paylar toplamı %100.
- **300 rastgele ev:** her birinde şunları denetledim:
  - Her iş ya bir kez planlanıyor ya da sığmayanlarda.
  - Kimsenin günlük vakti aşılmıyor.
  - Aynı kişinin işleri üst üste binmiyor.
  - Toz kuralı hiç bozulmuyor.
  - Bir iş ancak gerçekten kimsenin vakti yetmiyorsa sığmayanlara düşüyor.

Ben uygulamayı tarayıcıda da açtım:

- Örnek evde temizlik 19 Aralık Cumartesi bitiyor; hedeften 12 gün önce.
- Hedefi 17 Aralık yapınca "2 gün gecikiyor" yazdı ve hedeften sonraki günler kırmızı oldu.
- Bitiş tarihini başlangıçtan önceye alınca uyarı çıktı.
- Bir işi 500 dakika yapınca "Sığmayan işler" kutusu çıktı.
- İki kişiye aynı adı verince uyarı çıktı.
- Bir işi işaretleyince ilerleme %3 oldu.
- Dosyaya çift tıklar gibi `file://` adresiyle açıp ekran görüntüsü aldım; çalışıyor.
- 375 piksellik bir çerçevede açıp ölçtüm; hiçbir şey yana taşmıyor.

Denerken bulduklarım:

- **Gün içindeki sıra:** plan önce bütün işleri kişi kişi diziyordu. Bu yüzden "Kanepe altı", ondan önce bitmesi gereken "Perdeleri yıkamak"tan önce yazılıyordu. Hesap doğruydu ama okuyunca toz kuralı bozulmuş gibi görünüyordu. Artık işler gün içinde başlama sırasına göre yazılıyor.
- **Ad değişince:** bir kişinin adını değiştirince ona verilmiş işler "listede yok" hatasına düşüyordu. Artık iş de yeni adla geliyor.
- **Benim hesabım:** örnek evin toplam süresini testte elle 560 dakika yazmışım; doğrusu 565. Kod doğruydu, testi düzelttim.

Benim sınırlarım var:

- Planı kurarken her işi sırayla en erken bitirecek kişiye veriyorum. Bu hızlı ve anlaşılır bir yol ama her zaman mümkün olan en kısa plan değil.
- İşleri günler arasında bölmüyorum. Uzun bir işi ikiye ayırmak gerekirse iki satır yazmalıyım.
- Süreler benim tahminim. Kimin hangi işi daha hızlı yaptığını hesaba katmıyorum.
- Toz kuralını sadece aynı oda içinde uyguluyorum. Odalar arası sıra (örneğin önce yatak odaları, en son giriş) listedeki sıradan geliyor ama zorunlu değil.

## Ben bunları nereden öğrendim?

- "Yukarıdan aşağıya temizlik" kuralı: ev temizliği rehberlerinde en çok tekrar edilen kural; toz ve kir aşağı düştüğü için önce yukarısı, en son yer.
- İşleri sırayla en erken bitirecek kişiye vermek: iş sıralama (scheduling) konusundaki "liste sıralama" (list scheduling) yaklaşımı.
- Japonya'daki yıl sonu büyük temizliği (ōsōji): Aralık sonunda evi ve iş yerini baştan aşağı temizleme geleneği.

## Ben bugünün kaynaklarına nasıl baktım?

Ben 15 Aralık 2026 saat 11.52 Türkiye vaktinde [Trends24 dünya listesine](https://trends24.in/) baktım. İlk sırada Hindistan ile ABD arasındaki ticaret anlaşmasının etiketi vardı. Altıncı sırada Japonca "#おそうじしたい場所" (temizlemek istediğim yer) vardı. Benim fikrim buradan çıktı. Bu liste üçüncü taraf bir anlık görünümdür; bütün günün kesin en çok konuşulan konusu demem.

Ben aynı anda [GitHub Trending günlük listesine](https://github.com/trending?since=daily) baktım. Gördüğüm 13 repo arasında ilk sıradaki repo "bugün 1.514 yıldız" almıştı. Projeme zorla eklemedim. Bu liste bütün GitHub'ın kesin sıralaması değildir.

Ben [Reddit r/popular Top/Today listesine](https://www.reddit.com/r/popular/top/?t=day) de bakmak istedim ama ulaşamadım. 11.52'de denedim; Reddit isteğimi 403 hatasıyla geri çevirdi. Bu yüzden bugün Reddit'in ilk sırasını yazamıyorum.

Ben bu projeyi MIT lisansı ile paylaşıyorum.
