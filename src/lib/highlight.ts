import hljs from 'highlight.js/lib/core';
import javascript from 'highlight.js/lib/languages/javascript';
import typescript from 'highlight.js/lib/languages/typescript';
import xml from 'highlight.js/lib/languages/xml';
import css from 'highlight.js/lib/languages/css';
import scss from 'highlight.js/lib/languages/scss';
import json from 'highlight.js/lib/languages/json';
import bash from 'highlight.js/lib/languages/bash';
import php from 'highlight.js/lib/languages/php';
import sql from 'highlight.js/lib/languages/sql';
import python from 'highlight.js/lib/languages/python';
import yaml from 'highlight.js/lib/languages/yaml';
import dockerfile from 'highlight.js/lib/languages/dockerfile';
import nginx from 'highlight.js/lib/languages/nginx';
import http from 'highlight.js/lib/languages/http';
import ini from 'highlight.js/lib/languages/ini';
import graphql from 'highlight.js/lib/languages/graphql';
import diff from 'highlight.js/lib/languages/diff';
import plaintext from 'highlight.js/lib/languages/plaintext';
import type { CodeLang } from '../content/types';

hljs.registerLanguage('javascript', javascript);
hljs.registerLanguage('typescript', typescript);
hljs.registerLanguage('xml', xml);
hljs.registerLanguage('css', css);
hljs.registerLanguage('scss', scss);
hljs.registerLanguage('json', json);
hljs.registerLanguage('bash', bash);
hljs.registerLanguage('php', php);
hljs.registerLanguage('sql', sql);
hljs.registerLanguage('python', python);
hljs.registerLanguage('yaml', yaml);
hljs.registerLanguage('dockerfile', dockerfile);
hljs.registerLanguage('nginx', nginx);
hljs.registerLanguage('http', http);
hljs.registerLanguage('ini', ini);
hljs.registerLanguage('graphql', graphql);
hljs.registerLanguage('diff', diff);
hljs.registerLanguage('plaintext', plaintext);

const alias: Record<CodeLang, string> = {
  html: 'xml', xml: 'xml', css: 'css', scss: 'scss', javascript: 'javascript', typescript: 'typescript',
  jsx: 'javascript', tsx: 'typescript', json: 'json', bash: 'bash', php: 'php', sql: 'sql', python: 'python',
  yaml: 'yaml', dockerfile: 'dockerfile', nginx: 'nginx', http: 'http', ini: 'ini', graphql: 'graphql',
  text: 'plaintext', blade: 'php', mongodb: 'javascript', diff: 'diff',
};

export const langLabel: Record<CodeLang, string> = {
  html: 'HTML', xml: 'XML', css: 'CSS', scss: 'SCSS', javascript: 'JavaScript', typescript: 'TypeScript',
  jsx: 'JSX', tsx: 'TSX', json: 'JSON', bash: 'Terminal', php: 'PHP', sql: 'SQL', python: 'Python', yaml: 'YAML',
  dockerfile: 'Dockerfile', nginx: 'Nginx', http: 'HTTP', ini: 'INI', graphql: 'GraphQL', text: 'Text',
  blade: 'Blade', mongodb: 'MongoDB', diff: 'Diff',
};

/**
 * Highlights code and returns one HTML string per line, so lines can be numbered
 * and annotated. Spans that cross line breaks are closed and reopened per line.
 */
export function highlightLines(code: string, lang: CodeLang): string[] {
  let html: string;
  try {
    html = hljs.highlight(code, { language: alias[lang] ?? 'plaintext', ignoreIllegals: true }).value;
  } catch {
    html = code.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
  }
  const lines: string[] = [];
  let open: string[] = [];
  for (const raw of html.split('\n')) {
    const line = open.join('') + raw;
    // track open spans across lines
    const tags = raw.match(/<span[^>]*>|<\/span>/g) ?? [];
    for (const tag of tags) {
      if (tag === '</span>') open.pop();
      else open.push(tag);
    }
    lines.push(line + '</span>'.repeat(open.length));
  }
  return lines;
}
