import { useEffect, useId, useState } from 'react';
import mermaid from 'mermaid';

let initialized = false;

function ensureMermaidInit() {
  if (initialized) return;
  mermaid.initialize({
    startOnLoad: false,
    theme: 'dark',
    securityLevel: 'strict',
    themeVariables: {
      primaryColor: '#1d2022',
      primaryTextColor: '#fff8ed',
      primaryBorderColor: '#c7cece',
      lineColor: '#e1b3aa',
      secondaryColor: '#252b30',
      tertiaryColor: '#171a1c',
      background: '#111314',
      fontFamily: 'Geist, Space Grotesk, sans-serif',
    },
  });
  initialized = true;
}

export function MermaidDiagram({ chart, caption }) {
  const reactId = useId().replace(/:/g, '_');
  const [svg, setSvg] = useState('');
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    if (!chart) return;
    let cancelled = false;
    ensureMermaidInit();

    const normalized = chart.replace(/\\n/g, '\n').trim();
    mermaid
      .render(`mmd_${reactId}_${Date.now()}`, normalized)
      .then(({ svg: rendered }) => {
        if (!cancelled) {
          setSvg(rendered);
          setFailed(false);
        }
      })
      .catch(() => {
        if (!cancelled) setFailed(true);
      });

    return () => {
      cancelled = true;
    };
  }, [chart, reactId]);

  if (!chart) return null;

  return (
    <div className="rounded-2xl border border-white/15 bg-[#111314]/85 backdrop-blur-md p-4 overflow-x-auto">
      {failed ? (
        <pre className="text-xs font-mono text-[#c7cece] whitespace-pre-wrap">{chart}</pre>
      ) : svg ? (
        <div
          className="flex justify-center [&>svg]:max-w-full [&>svg]:h-auto"
          dangerouslySetInnerHTML={{ __html: svg }}
        />
      ) : (
        <div className="h-28 flex items-center justify-center text-xs text-[#c5b9b8]">
          Rendering optical diagram...
        </div>
      )}
      {caption && (
        <p className="mt-3 text-center exuvia-label text-[#c5b9b8]">{caption}</p>
      )}
    </div>
  );
}
