import React from 'react';

const renderStyledText = (text: string) => {
    const parts = text.split(/(\*\*.*?\*\*)/g);
    return parts.map((part, i) => {
        if (part.startsWith('**') && part.endsWith('**')) {
            return <strong key={i} className="font-semibold text-slate-800 dark:text-slate-100">{part.slice(2, -2)}</strong>;
        }
        return part;
    });
};

export const MarkdownRenderer: React.FC<{ content: string | undefined }> = ({ content }) => {
    if (!content) return null;
    
    const blocks = content.split(/\n{2,}/);

    return (
        <>
            {blocks.map((block, blockIndex) => {
                const lines = block.split('\n');
                const isList = lines.every(line => line.trim().startsWith('* ') || line.trim() === '');
                
                if (isList) {
                    return (
                        <ul key={blockIndex} className="list-disc pl-5 space-y-1">
                            {lines.filter(line => line.trim().startsWith('* ')).map((line, lineIndex) => (
                                <li key={lineIndex}>
                                    {renderStyledText(line.trim().substring(2))}
                                </li>
                            ))}
                        </ul>
                    );
                } else {
                    return (
                        <p key={blockIndex}>
                            {lines.map((line, lineIndex) => (
                                <React.Fragment key={lineIndex}>
                                    {renderStyledText(line)}
                                    {lineIndex < lines.length - 1 && <br />}
                                </React.Fragment>
                            ))}
                        </p>
                    );
                }
            })}
        </>
    );
};