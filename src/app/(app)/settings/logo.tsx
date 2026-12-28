"use client";

import { useState } from "react";

/** Makes the picture small in the browser and sends it with the form. */
export default function LogoField({ start }: { start: string }) {
  const [logo, setLogo] = useState(start);
  const [error, setError] = useState("");
  async function choose(file?: File) {
    if (!file) return;
    setError("");
    try {
      const picture = await createImageBitmap(file);
      const scale = Math.min(1, 480 / Math.max(picture.width, picture.height));
      const canvas = document.createElement("canvas");
      canvas.width = Math.max(1, Math.round(picture.width * scale));
      canvas.height = Math.max(1, Math.round(picture.height * scale));
      canvas.getContext("2d")!.drawImage(picture, 0, 0, canvas.width, canvas.height);
      let data = canvas.toDataURL("image/png");
      if (data.length > 290_000) {
        const c = canvas.getContext("2d")!;
        c.globalCompositeOperation = "destination-over";
        c.fillStyle = "#fff";
        c.fillRect(0, 0, canvas.width, canvas.height);
        data = canvas.toDataURL("image/jpeg", 0.85);
      }
      setLogo(data);
    } catch {
      setError("This picture cannot be read. Use a PNG or JPG file.");
    }
  }
  return (
    <div>
      <span className="mb-1.5 block text-sm font-medium">Logo</span>
      <input type="hidden" name="logo" value={logo} />
      <div className="flex flex-wrap items-center gap-3">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        {logo && <img src={logo} alt="Your logo" className="h-14 max-w-40 rounded-lg border border-line object-contain p-1" />}
        <label className="btn-soft cursor-pointer focus-within:outline-2 focus-within:outline-brand">{logo ? "Change" : "Choose a picture"}<input type="file" accept="image/png,image/jpeg,image/webp" className="sr-only" onChange={(e) => choose(e.target.files?.[0])} /></label>
        {logo && <button type="button" className="btn-soft" onClick={() => setLogo("")}>Remove</button>}
      </div>
      {error && <p role="alert" className="mt-2 text-sm text-red-700">{error}</p>}
    </div>
  );
}
