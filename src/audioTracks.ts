// Verify the published River recordings before the server starts the exam clock.
export const hashes = [
  "fd5679e55df12d824fa70a718b3204d9c0841b614376ab3431e997c34e276d3f",
  "794a23233d4de5057fb54aa1848f65b85b3cd47f00a5512237bc47e28f640553",
  "c74df3d8afd4ae05020a190b16c755db71c8ec716fd4b9ad190e22bfefa9936d",
  "73f027aa196a8b1cc8da620667b2f54eb070400028a13380453ba039911e1fd0",
];
const sources: string[] = [];
export const trackSource = (i: number) => sources[i] || `/river-${i}.mp3`;
export async function prepareAudio() {
  for (const [i, hash] of hashes.entries()) {
    if (sources[i]) continue;
    try {
      const response = await fetch(trackSource(i), { signal: AbortSignal.timeout(25000) });
      if (!response.ok) throw Error();
      const bytes = await response.arrayBuffer();
      const digest = await crypto.subtle.digest("SHA-256", bytes);
      if (
        Array.from(new Uint8Array(digest), (b) => b.toString(16).padStart(2, "0")).join("") !== hash
      )
        throw Error();
      const src = URL.createObjectURL(new Blob([bytes], { type: "audio/mpeg" }));
      try {
        await new Promise<void>((resolve, reject) => {
          const a = new Audio();
          const timeout = setTimeout(() => reject(Error()), 10000);
          a.oncanplay = () => {
            clearTimeout(timeout);
            resolve();
          };
          a.onerror = () => {
            clearTimeout(timeout);
            reject(Error());
          };
          a.src = src;
          a.load();
        });
        sources[i] = src;
      } catch (e) {
        URL.revokeObjectURL(src);
        throw e;
      }
    } catch {
      throw Error(
        `Recording ${i + 1} could not be verified. No timer has started. Check your connection and try again.`,
      );
    }
  }
}
