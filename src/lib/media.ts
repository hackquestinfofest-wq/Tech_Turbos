/** Photos and voice notes for reports, kept small for slow networks. */

/** Shrink a photo to at most `max` px on the long side, as a JPEG data URL. */
export async function compressImage(file: File, max = 960, quality = 0.7): Promise<string> {
  const bitmap = await createImageBitmap(file);
  const scale = Math.min(1, max / Math.max(bitmap.width, bitmap.height));
  const canvas = document.createElement("canvas");
  canvas.width = Math.round(bitmap.width * scale);
  canvas.height = Math.round(bitmap.height * scale);
  canvas.getContext("2d")!.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  return canvas.toDataURL("image/jpeg", quality);
}

export function blobToDataUrl(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result as string);
    reader.onerror = () => reject(reader.error);
    reader.readAsDataURL(blob);
  });
}

/** Start recording; call the returned stop() to get the note as a data URL. Max 60 s. */
export async function startVoiceNote(): Promise<{ stop: () => Promise<string> }> {
  const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
  const recorder = new MediaRecorder(stream, { audioBitsPerSecond: 24_000 });
  const chunks: Blob[] = [];
  recorder.ondataavailable = (e) => chunks.push(e.data);
  const finished = new Promise<string>((resolve, reject) => {
    recorder.onstop = () => {
      stream.getTracks().forEach((t) => t.stop());
      blobToDataUrl(new Blob(chunks, { type: recorder.mimeType })).then(resolve, reject);
    };
  });
  recorder.start();
  const timeout = setTimeout(() => recorder.state === "recording" && recorder.stop(), 60_000);
  return {
    stop: () => {
      clearTimeout(timeout);
      if (recorder.state === "recording") recorder.stop();
      return finished;
    },
  };
}

export function getPosition(timeoutMs = 10_000): Promise<[number, number]> {
  return new Promise((resolve, reject) => {
    if (!("geolocation" in navigator)) return reject(new Error("no geolocation"));
    navigator.geolocation.getCurrentPosition(
      (p) => resolve([p.coords.latitude, p.coords.longitude]),
      reject,
      { enableHighAccuracy: true, timeout: timeoutMs, maximumAge: 60_000 },
    );
  });
}
