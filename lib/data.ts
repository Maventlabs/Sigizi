export type Child = { id:string; name:string; initials:string; birth:string; age:number; sex:'Laki-laki'|'Perempuan'; parent:string; area:string; device:string; weight:number; height:number; status:'Normal'|'Perlu Perhatian'|'Berisiko Tinggi'; measured:string }

export const children: Child[] = [
{id:'ara',name:'Ara Putri Lestari',initials:'AP',birth:'2025-04-12',age:15,sex:'Perempuan',parent:'Rina Lestari',area:'Posyandu Melati',device:'SGZ-042',weight:8.1,height:71.8,status:'Berisiko Tinggi',measured:'Hari ini, 09:42'},
{id:'bima',name:'Bima Pratama',initials:'BP',birth:'2024-10-03',age:21,sex:'Laki-laki',parent:'Dewi Pratama',area:'Posyandu Melati',device:'SGZ-018',weight:10.6,height:80.2,status:'Normal',measured:'Hari ini, 08:31'},
{id:'citra',name:'Citra Azzahra',initials:'CA',birth:'2025-09-22',age:10,sex:'Perempuan',parent:'Siti Aminah',area:'Posyandu Mawar',device:'SGZ-027',weight:7.2,height:67.4,status:'Perlu Perhatian',measured:'Kemarin, 15:20'},
{id:'dafa',name:'Dafa Akbar',initials:'DA',birth:'2026-01-09',age:7,sex:'Laki-laki',parent:'Nia Akbar',area:'Posyandu Mawar',device:'SGZ-035',weight:7.8,height:68.9,status:'Normal',measured:'2 hari lalu'},
{id:'elina',name:'Elina Sari',initials:'ES',birth:'2025-01-14',age:18,sex:'Perempuan',parent:'Ayu Sari',area:'Puskesmas Utama',device:'SGZ-051',weight:9.0,height:75.2,status:'Perlu Perhatian',measured:'3 hari lalu'},
]
export const growth = [
{month:'Mar',weight:7.1,height:66.2,median:68},{month:'Apr',weight:7.3,height:67.1,median:69},{month:'Mei',weight:7.5,height:68.2,median:70},{month:'Jun',weight:7.7,height:69.4,median:71},{month:'Jul',weight:7.9,height:70.5,median:72},{month:'Agu',weight:8.1,height:71.8,median:73},
]
export const activity = ['Pengukuran Ara diterima via MQTT','Data Bima diperbarui oleh Sari Dewi','Rekomendasi Citra dibuat ulang','Laporan Juli berhasil diekspor']
