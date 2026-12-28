/** PostgREST memotong jawaban di 1000 baris; ambil per halaman sampai habis. Kueri wajib berurutan pasti (akhiri dengan id). */
export async function semuaBaris<T, G = { message: string }>(
  ambil: (dari: number, sampai: number) => PromiseLike<{ data: unknown; error: G | null }>,
  jadiGalat: (e: G) => Error
): Promise<T[]> {
  const hasil: T[] = [];
  for (let dari = 0; ; dari += 1000) {
    const { data, error } = await ambil(dari, dari + 999);
    if (error) throw jadiGalat(error);
    const baris = (data ?? []) as T[];
    hasil.push(...baris);
    if (baris.length < 1000) return hasil;
  }
}
