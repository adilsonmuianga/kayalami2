"use client";
export default function ArtistError({ reset }: { reset: () => void }) { return <div className="ka-portal-error" role="alert"><h1>Não foi possível carregar o teu espaço.</h1><p>Verifica a ligação e tenta novamente. Os dados guardados permanecem preservados.</p><button className="ka-portal-button" onClick={reset}>Tentar novamente</button></div>; }
