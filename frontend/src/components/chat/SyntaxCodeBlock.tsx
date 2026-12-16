import React from 'react';
import { PrismAsyncLight as SyntaxHighlighter } from 'react-syntax-highlighter';
import { vscDarkPlus } from 'react-syntax-highlighter/dist/esm/styles/prism';

interface SyntaxCodeBlockProps {
  language: string;
  children: React.ReactNode;
  [key: string]: any;
}

const SyntaxCodeBlock: React.FC<SyntaxCodeBlockProps> = ({ language, children, ...props }) => {
  return (
    <SyntaxHighlighter
      style={vscDarkPlus as any}
      language={language}
      PreTag="div"
      {...props}
    >
      {String(children).replace(/\n$/, '')}
    </SyntaxHighlighter>
  );
};

export default SyntaxCodeBlock;
