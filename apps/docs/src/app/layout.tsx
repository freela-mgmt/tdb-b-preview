import type {ReactNode} from 'react';import './globals.css';
export const metadata={title:'TDB´B — Project documentation',robots:{index:false,follow:false}};
export default function Layout({children}:{children:ReactNode}){return <html lang="en"><body className="bg-paper font-sans text-ink">{children}</body></html>;}
