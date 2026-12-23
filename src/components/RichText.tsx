import { useMemo } from 'react';
import { renderRichTextToHtml } from '../lib/katexRender';

interface RichTextProps {
  text: string;
  className?: string;
  as?: 'div' | 'p' | 'span';
}

export function RichText({ text, className, as = 'span' }: RichTextProps) {
  const html = useMemo(() => renderRichTextToHtml(text), [text]);
  const Tag = as;
  return <Tag className={`rich-math ${className ?? ''}`.trim()} dangerouslySetInnerHTML={{ __html: html }} />;
}
