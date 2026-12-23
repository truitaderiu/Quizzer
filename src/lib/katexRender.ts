import katex from 'katex';

function escapeHtml(text: string): string {
  return text
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;');
}

function formatInlineMarkdown(escaped: string): string {
  return escaped
    .replace(/`([^`]+)`/g, '<code class="inline-code">$1</code>')
    .replace(/\*\*([\s\S]+?)\*\*/g, '<strong>$1</strong>')
    .replace(/\*([^*\n]+)\*/g, '<em>$1</em>');
}

const MATH_TOKEN_RE = /(\$\$[\s\S]+?\$\$|\$(?:\\.|[^$\n])+\$)/g;

export function renderRichTextToHtml(input: string): string {
  if (!input) return '';
  const mathSlots: string[] = [];
  const withPlaceholders = input.replace(MATH_TOKEN_RE, (match) => {
    let rendered = '';
    if (match.startsWith('$$') && match.endsWith('$$') && match.length > 4) {
      rendered = katex.renderToString(match.slice(2, -2).trim(), {
        displayMode: true,
        throwOnError: false,
        strict: false,
      });
    } else if (match.startsWith('$') && match.endsWith('$') && match.length > 2) {
      rendered = katex.renderToString(match.slice(1, -1).trim(), {
        displayMode: false,
        throwOnError: false,
        strict: false,
      });
    } else {
      return match;
    }
    const idx = mathSlots.length;
    mathSlots.push(rendered);
    return `@@KATEX_${idx}@@`;
  });

  const formatted = formatInlineMarkdown(escapeHtml(withPlaceholders)).replace(/\n/g, '<br />');
  return formatted.replace(/@@KATEX_(\d+)@@/g, (_, idxStr: string) => mathSlots[Number(idxStr)] ?? '');
}

export function renderLatexToHtml(expr: string, displayMode = false): string {
  return katex.renderToString(expr, {
    displayMode,
    throwOnError: false,
    strict: false,
  });
}
