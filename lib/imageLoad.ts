function isHeic(file: File): boolean {
  const name = file.name.toLowerCase();
  return (
    file.type === "image/heic" ||
    file.type === "image/heif" ||
    name.endsWith(".heic") ||
    name.endsWith(".heif")
  );
}

export async function fileToImage(file: File): Promise<HTMLImageElement> {
  let blob: Blob = file;

  if (isHeic(file)) {
    const heic2any = (await import("heic2any")).default;
    const converted = await heic2any({ blob: file, toType: "image/jpeg", quality: 0.92 });
    blob = Array.isArray(converted) ? converted[0] : converted;
  }

  const objectUrl = URL.createObjectURL(blob);
  try {
    const img = new Image();
    img.decoding = "async";
    await new Promise<void>((resolve, reject) => {
      img.onload = () => resolve();
      img.onerror = () => reject(new Error("Could not read that image."));
      img.src = objectUrl;
    });
    return img;
  } finally {
    // Object URL is kept alive by the loaded <img> internally decoded bitmap in memory;
    // revoke after decode on next tick to avoid a flash of broken image in some browsers.
    setTimeout(() => URL.revokeObjectURL(objectUrl), 1000);
  }
}
