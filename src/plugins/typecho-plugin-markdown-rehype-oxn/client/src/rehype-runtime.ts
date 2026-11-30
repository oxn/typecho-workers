import { REFRACTOR_SUPPORTED_LANGUAGES } from '../lib/refractor-languages';
type RuntimeApi = { initialize(root: Element): void };
type BlurhashRuntimeApi = { initialize(root: Element, lazy: boolean): void };
declare global {
 interface Window {
  __oxnMarkdownEnhancer?: { initialize(): void };
  __oxnMarkdownMathRuntime?: RuntimeApi;
  __oxnMarkdownMermaidRuntime?: { mermaid: any };
  __oxnMarkdownHighlightRuntime?: RuntimeApi;
  __oxnMarkdownBlurhashRuntime?: BlurhashRuntimeApi;
 }
}
(() => {
 if (window.__oxnMarkdownEnhancer) {
  window.__oxnMarkdownEnhancer.initialize();
  return;
 }
 const entry = document.currentScript as HTMLScriptElement | null;
 const flags = {
  math: entry?.dataset.math === '1',
  mermaid: entry?.dataset.mermaid === '1',
  highlight: entry?.dataset.highlight === '1',
  blurhash: entry?.dataset.blurhash === '1',
  lazyImages: entry?.dataset.lazyImages === '1',
  loadingMode: entry?.dataset.loading === 'full' ? 'full' : 'ondemand',
 };
 const rootSelector = '.warm-prose, .toc-content, [itemprop="articleBody"]';
 const pending = new Map<string, Promise<void>>();
 const stylePending = new Map<string, Promise<void>>();
 const roots = () => Array.from(document.querySelectorAll(rootSelector));
 function loadStyle(file: string, id: string): Promise<void> {
  if (document.getElementById(id)) return Promise.resolve();
  const current = stylePending.get(file);
  if (current) return current;
  const promise = new Promise<void>((resolve, reject) => {
   const link = document.createElement('link');
   link.id = id;
   link.rel = 'stylesheet';
   link.href = '/__plugin-assets/typecho-plugin-markdown-rehype-oxn/' + file;
   link.onload = () => resolve();
   link.onerror = () => {
    link.remove();
    reject(new Error(file + ' failed to load'));
   };
   document.head.append(link);
  }).catch(error => {
   stylePending.delete(file);
   console.error('[Markdown Rehype OXN]', error);
  });
  stylePending.set(file, promise);
  return promise;
 }
 function load(file: string, globalName: keyof Window): Promise<void> {
  if (window[globalName]) return Promise.resolve();
  const current = pending.get(file);
  if (current) return current;
  const promise = new Promise<void>((resolve, reject) => {
   const script = document.createElement('script');
   script.src = '/__plugin-assets/typecho-plugin-markdown-rehype-oxn/' + file;
   script.async = true;
   script.onload = () => window[globalName] ? resolve() : reject(new Error(file + ' did not expose runtime'));
   script.onerror = () => reject(new Error(file + ' failed to load'));
   document.head.append(script);
  }).catch(error => {
   pending.delete(file);
   console.error('[Markdown Rehype OXN]', error);
  });
  pending.set(file, promise);
  return promise;
 }
 function hasMath(root: Element): boolean {
  const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
  const excluded = 'pre,code,script,style,textarea,.katex,.tex2jax_ignore,[data-tex2jax-ignore]';
  const blockSelector = 'p,div,li,blockquote,td,th,h1,h2,h3,h4,h5,h6,section,article';
  let text = '';
  let previousBlock: Element | null = null;
  let node: Node | null;

  while ((node = walker.nextNode())) {
   const parent = node.parentElement;
   if (!parent || parent.closest(excluded)) {
    text += '\n';
    previousBlock = null;
    continue;
   }
   const block = parent.closest(blockSelector) || root;
   if (previousBlock && block !== previousBlock) text += '\n';
   text += node.textContent || '';
   previousBlock = block;
  }

  const isEscaped = (value: string, index: number): boolean => {
   let slashes = 0;
   for (let i = index - 1; i >= 0 && value[i] === '\\'; i--) slashes++;
   return slashes % 2 === 1;
  };
  const hasDollarPair = (value: string, start: number, width: number): boolean => {
   for (let i = start + width; i < value.length; i++) {
    if (value[i] !== '$' || isEscaped(value, i)) continue;
    if (width === 1 && value[i + 1] === '$') continue;
    if (width === 2 && value[i + 1] !== '$') continue;
    return true;
   }
   return false;
  };

  for (let i = 0; i < text.length; i++) {
   if (text[i] === '$' && !isEscaped(text, i)) {
    const width = text[i + 1] === '$' ? 2 : 1;
    if (hasDollarPair(text, i, width)) return true;
   }
   if (text[i] === '\\' && !isEscaped(text, i) && (text[i + 1] === '(' || text[i + 1] === '[')) {
    const closing = text[i + 1] === '(' ? '\\)' : '\\]';
    if (text.indexOf(closing, i + 2) !== -1) return true;
   }
  }
  return false;
 }
 function hasMermaid(root: Element): boolean {
  const selector = 'pre > code.language-mermaid';
  return root.matches(selector) || !!root.querySelector(selector);
 }
 function hasHighlight(root: Element): boolean {
  if (!Array.isArray(REFRACTOR_SUPPORTED_LANGUAGES)) return false;
  const selector = 'pre > code[class*="language-"]';
  const codes = Array.from(root.querySelectorAll<HTMLElement>(selector));
  if (root.matches(selector)) codes.unshift(root as HTMLElement);
  return codes.some(code => {
   const match = /(?:^|\s)language-([\w+-]+)/.exec(code.className);
   const language = match?.[1]?.toLowerCase() || '';
   return !!language
    && language !== 'mermaid'
    && language !== 'text'
    && language !== 'plain'
    && REFRACTOR_SUPPORTED_LANGUAGES.includes(language as typeof REFRACTOR_SUPPORTED_LANGUAGES[number]);
  });
 }
 function hasBlurhash(root: Element): boolean {
  const selector = 'img[data-oxn-blurhash-src],img[src*="#blurhash="]';
  return root.matches(selector) || !!root.querySelector(selector);
 }
 function prepareMermaid(root: Element): boolean {
  const selector = 'pre > code.language-mermaid';
  const codes = Array.from(root.querySelectorAll<HTMLElement>(selector));
  if (root.matches(selector)) codes.unshift(root as HTMLElement);

  let prepared = false;
  codes.forEach(code => {
   const original = code.parentElement as HTMLElement | null;
   if (!original) return;
   const source = code.textContent || '';
   const light = document.createElement('pre');
   light.className = 'mermaid_default dark:hidden';
   light.textContent = source;
   const dark = document.createElement('pre');
   dark.className = 'mermaid_dark dark:block hidden';
   dark.textContent = source;
   original.replaceWith(light, dark);
   prepared = true;
  });
  return prepared;
 }

 let mermaidRenderScheduled = false;
 let mermaidRenderChain: Promise<void> = Promise.resolve();
 function scheduleMermaidRender(mermaid: any): void {
  if (mermaidRenderScheduled) return;
  mermaidRenderScheduled = true;
  Promise.resolve().then(() => {
   mermaidRenderScheduled = false;
   mermaidRenderChain = mermaidRenderChain.then(async () => {
    const lightNodes = document.querySelectorAll('pre.mermaid_default:not([data-processed])');
    if (lightNodes.length) {
     mermaid.initialize({
      startOnLoad: false,
      theme: 'default',
     });
     await mermaid.run({
      suppressErrors: true,
      nodes: lightNodes,
     });
    }

    const darkNodes = document.querySelectorAll('pre.mermaid_dark:not([data-processed])');
    if (darkNodes.length) {
     mermaid.initialize({
      startOnLoad: false,
      theme: 'dark',
     });
     await mermaid.run({
      suppressErrors: true,
      nodes: darkNodes,
     });
    }
   }).catch((error: unknown) => {
    console.error('[Markdown Rehype OXN] Mermaid render failed:', error);
   });
  });
 }
 let scheduled = false;
 const pendingScopes = new Set<Element>();
 function rootsWithin(node: Element): Element[] {
  if (node.matches(rootSelector)) return [node];
  const nested = Array.from(node.querySelectorAll(rootSelector));
  if (nested.length) return nested;
  return node.closest(rootSelector) ? [node] : [];
 }
 function initialize(scope?: Element): void {
  const currentRoots = scope ? rootsWithin(scope) : roots();
  if (flags.loadingMode === 'full') {
   const targets = scope ? currentRoots : roots();
   if (flags.blurhash) {
    const blurhashTargets = scope ? [scope] : roots();
    void load('blurhash-runtime.js','__oxnMarkdownBlurhashRuntime').then(() => {
     const runtime = window.__oxnMarkdownBlurhashRuntime;
     if (runtime) blurhashTargets.forEach(root => runtime.initialize(root, flags.lazyImages));
    });
   }
   if (flags.math) {
    void loadStyle('katex-inline.css','oxn-markdown-rehype-katex')
     .then(() => load('math-runtime.js','__oxnMarkdownMathRuntime'))
     .then(() => {
      const runtime = window.__oxnMarkdownMathRuntime;
      if (runtime) targets.forEach(root => runtime.initialize(root));
     });
   }
   if (flags.mermaid) {
    void load('mermaid-runtime.js','__oxnMarkdownMermaidRuntime')
     .then(() => {
      const runtime = window.__oxnMarkdownMermaidRuntime;
      if (runtime) {
       targets.forEach(root => prepareMermaid(root));
       scheduleMermaidRender(runtime.mermaid);
      }
     });
   }
   if (flags.highlight) {
    void loadStyle('rehype-styles.css','oxn-markdown-rehype-styles')
     .then(() => load('highlight-runtime.js','__oxnMarkdownHighlightRuntime'))
     .then(() => {
      const runtime = window.__oxnMarkdownHighlightRuntime;
      if (runtime) targets.forEach(root => runtime.initialize(root));
     });
   }
   return;
  }

  for (const root of currentRoots) {
   if (flags.blurhash && hasBlurhash(root)) {
    const blurhashTarget = scope || root;
    void load('blurhash-runtime.js','__oxnMarkdownBlurhashRuntime')
     .then(() => window.__oxnMarkdownBlurhashRuntime?.initialize(blurhashTarget, flags.lazyImages));
   }
   if (flags.math && hasMath(root)) {
    void loadStyle('katex-inline.css','oxn-markdown-rehype-katex')
     .then(() => load('math-runtime.js','__oxnMarkdownMathRuntime'))
     .then(() => window.__oxnMarkdownMathRuntime?.initialize(root));
   }
   if (flags.mermaid && hasMermaid(root)) {
    void load('mermaid-runtime.js','__oxnMarkdownMermaidRuntime')
     .then(() => {
      const runtime = window.__oxnMarkdownMermaidRuntime;
      if (runtime) {
       if (prepareMermaid(root)) scheduleMermaidRender(runtime.mermaid);
      }
     });
   }
   if (flags.highlight && hasHighlight(root)) {
    void loadStyle('rehype-styles.css','oxn-markdown-rehype-styles')
     .then(() => load('highlight-runtime.js','__oxnMarkdownHighlightRuntime'))
     .then(() => window.__oxnMarkdownHighlightRuntime?.initialize(root));
   }
  }
 }
 function schedule(scopes?: Element[]): void {
  scopes?.forEach(scope => pendingScopes.add(scope));
  if (scheduled) return;
  scheduled = true;
  Promise.resolve().then(() => {
   scheduled = false;
   if (!pendingScopes.size) {
    initialize();
    return;
   }
   const scopesToProcess = Array.from(pendingScopes);
   pendingScopes.clear();
   scopesToProcess.forEach(scope => initialize(scope));
  });
 }
 {
  const observer = new MutationObserver(records => {
   const scopes = new Set<Element>();
   for (const record of records) {
    record.addedNodes.forEach(added => {
     const element = added.nodeType === Node.ELEMENT_NODE
      ? added as Element
      : added.parentElement;
     if (!element) return;
     rootsWithin(element).forEach(root => scopes.add(root));
    });
   }
   if (scopes.size) schedule(Array.from(scopes));
  });
  observer.observe(document.documentElement,{childList:true,subtree:true});
 }
 if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded',() => initialize(),{once:true});
 else initialize();
 window.addEventListener('instantclick:newpage',() => schedule());
 window.__oxnMarkdownEnhancer = {initialize};
})();
