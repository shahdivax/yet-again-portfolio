// Builds every favicon and app icon from the cat-in-a-box drawing (.art-originals/icon-cat.png).
// Run: node scripts/make-icons.mjs
import fs from "node:fs";
import sharp from "sharp";

const SRC = ".art-originals/icon-cat.png";
const PAPER = "#f8eddc";
const clear = { r: 0, g: 0, b: 0, alpha: 0 };

/** ICO files can hold PNGs directly: a 6-byte header, a 16-byte entry per size, then the images. */
function ico(pngs) {
    const header = Buffer.alloc(6);
    header.writeUInt16LE(0, 0);
    header.writeUInt16LE(1, 2);
    header.writeUInt16LE(pngs.length, 4);
    let offset = 6 + 16 * pngs.length;
    const entries = pngs.map(({ size, data }) => {
        const e = Buffer.alloc(16);
        e.writeUInt8(size >= 256 ? 0 : size, 0);
        e.writeUInt8(size >= 256 ? 0 : size, 1);
        e.writeUInt16LE(1, 4);
        e.writeUInt16LE(32, 6);
        e.writeUInt32LE(data.length, 8);
        e.writeUInt32LE(offset, 12);
        offset += data.length;
        return e;
    });
    return Buffer.concat([header, ...entries, ...pngs.map((p) => p.data)]);
}

{
    const trimmed = await sharp(SRC).trim().toBuffer({ resolveWithObject: true });
    const { width: w, height: h } = trimmed.info;
    const square = await sharp(trimmed.data).resize(1024, 1024, { fit: "contain", background: clear }).png().toBuffer();
    // At 16px the box swallows the face, so the smallest icon is just the head: ears to chin.
    const headSide = Math.round(Math.min(w, h) * 0.72);
    const head = await sharp(trimmed.data)
        .extract({ left: Math.round((w - headSide) / 2), top: 0, width: headSide, height: headSide })
        .resize(1024, 1024)
        .png()
        .toBuffer();

    const plain = (img, s) => sharp(img).resize(s, s).png({ palette: s > 48, quality: 92, effort: 10 }).toBuffer();
    /** On paper with breathing room, for home screens that don't allow transparency. */
    const onPaper = async (s, pad = 0.14) => {
        const inner = Math.round(s * (1 - 2 * pad));
        return sharp({ create: { width: s, height: s, channels: 4, background: PAPER } })
            .composite([{ input: await plain(square, inner), gravity: "center" }])
            .png({ palette: true, quality: 92, effort: 10 })
            .toBuffer();
    };

    fs.writeFileSync("app/favicon.ico", ico([
        { size: 16, data: await plain(head, 16) },
        { size: 32, data: await plain(square, 32) },
        { size: 48, data: await plain(square, 48) },
    ]));
    fs.writeFileSync("app/icon.png", await plain(square, 192));
    fs.writeFileSync("app/apple-icon.png", await onPaper(180, 0.1));
    fs.writeFileSync("public/favicon-16x16.png", await plain(head, 16));
    fs.writeFileSync("public/favicon-32x32.png", await plain(square, 32));
    fs.writeFileSync("public/apple-touch-icon.png", await onPaper(180, 0.1));
    fs.writeFileSync("public/android-chrome-192x192.png", await onPaper(192));
    fs.writeFileSync("public/android-chrome-512x512.png", await onPaper(512));
    console.log("icons written");
}
