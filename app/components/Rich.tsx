// Renders text with **bold** spans, used to highlight metrics in bullets.
export default function Rich({ text }: { text: string }) {
  return (
    <>
      {text.split(/(\*\*[^*]+\*\*)/g).map((part, i) =>
        part.startsWith("**") ? (
          <strong key={i} className="font-semibold text-premium-900">{part.slice(2, -2)}</strong>
        ) : (
          part
        )
      )}
    </>
  );
}
