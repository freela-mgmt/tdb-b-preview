import changelog from '../../../content/en-US/changelog.json';
export default function Changelog(){return <main className="mx-auto max-w-3xl px-6 py-16"><h1 className="font-display text-4xl">{changelog.title}</h1><pre className="mt-8 whitespace-pre-wrap font-sans leading-relaxed">{changelog.body}</pre></main>;}
