/*
|-----------------------------------------
| setting up the shared logo for PDF marksheets and reports
|-----------------------------------------
*/

/** Trim only the logo's white margins in memory; the original brand asset stays unchanged. */
export async function marksheetLogo() {
  const logo = await new Promise<HTMLImageElement>((resolve, reject) => {
    const image = new Image();
    image.onload = () => resolve(image);
    image.onerror = () => reject(new Error("Could not load the marksheet logo."));
    image.src = "/Logo.png";
  });
  const source = document.createElement("canvas");
  source.width = logo.naturalWidth;
  source.height = logo.naturalHeight;
  const context = source.getContext("2d");
  if (!context) throw new Error("Could not prepare the marksheet logo.");
  context.drawImage(logo, 0, 0);
  const pixels = context.getImageData(0, 0, source.width, source.height).data;
  let left = source.width,
    top = source.height,
    right = 0,
    bottom = 0;
  for (let y = 0; y < source.height; y++) {
    for (let x = 0; x < source.width; x++) {
      const offset = (y * source.width + x) * 4;
      if (pixels[offset + 3] > 16 && (pixels[offset] < 245 || pixels[offset + 1] < 245 || pixels[offset + 2] < 245)) {
        left = Math.min(left, x);
        right = Math.max(right, x);
        top = Math.min(top, y);
        bottom = Math.max(bottom, y);
      }
    }
  }
  if (right <= left || bottom <= top) return source;
  left = Math.max(0, left - 12);
  top = Math.max(0, top - 12);
  const cropped = document.createElement("canvas");
  cropped.width = Math.min(source.width - left, right - left + 13);
  cropped.height = Math.min(source.height - top, bottom - top + 13);
  const cropContext = cropped.getContext("2d");
  if (!cropContext) throw new Error("Could not prepare the marksheet logo.");
  cropContext.fillStyle = "#ffffff";
  cropContext.fillRect(0, 0, cropped.width, cropped.height);
  cropContext.drawImage(source, left, top, cropped.width, cropped.height, 0, 0, cropped.width, cropped.height);
  return cropped;
}
