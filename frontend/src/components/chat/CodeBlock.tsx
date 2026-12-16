import React, { Suspense, lazy } from 'react';

const SyntaxCodeBlock = lazy(() => import('./SyntaxCodeBlock'));

interface CodeBlockProps {
  language: string;
  children: React.ReactNode;
  [key: string]: any;
}

export const CodeBlock: React.FC<CodeBlockProps> = ({ language, children, ...props }) => {
  return (
    <Suspense
      fallback={
        <pre className="bg-black/40 rounded-lg p-3 overflow-x-auto text-xs font-mono text-gray-200">
          <code>{String(children).replace(/\n$/, '')}</code>
        </pre>
      }
    >
      <SyntaxCodeBlock language={language} {...props}>
        {children}
      </SyntaxCodeBlock>
    </Suspense>
  );
};
