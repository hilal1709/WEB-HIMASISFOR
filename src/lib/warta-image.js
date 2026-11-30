export const IMAGE_DESCRIPTION = "Deskripsi foto";

export function insertWartaImage(content, position, url) {
  const at = Math.max(0, Math.min(position, content.length));
  const image = `\n\n![${IMAGE_DESCRIPTION}](${url})\n\n`;
  if (content.length + image.length > 60000) return null;
  return { content: content.slice(0, at) + image + content.slice(at), selection: at + 4 };
}
