'use client';
import {useState} from 'react';
import {useRouter} from 'next/navigation';
import Link from 'next/link';
import {useLanguage} from '@/components/i18n/language-context';

export type ArtistNotification={id:string;title:string;message:string;read_at:string|null;created_at:string};

export function ArtistNotifications({items}:{items:ArtistNotification[]}) {
  const {language}=useLanguage();
  const isEn=language==='en';
  const [busy,setBusy]=useState('');const [error,setError]=useState('');const router=useRouter();
  return <section className="ka-form-card ka-notifications" aria-label={isEn?'Team notifications':'Notificações da equipa'}><h2>{isEn?'Team notifications':'Notificações da equipa'}</h2>{!items.length&&<p>{isEn?'You have no notifications yet. Decisions about your profile will appear here.':'Ainda não tens notificações. As decisões sobre o teu perfil aparecerão aqui.'}</p>}{items.map(item=><article key={item.id}><strong>{!item.read_at&&<span className="ka-unread-dot" aria-label={isEn?'Unread':'Não lida'}/>}{item.title}</strong><p style={{whiteSpace:'pre-wrap'}}>{item.message}</p><time dateTime={item.created_at}>{new Intl.DateTimeFormat(isEn?'en-GB':'pt-MZ',{timeZone:'Africa/Maputo',dateStyle:'medium',timeStyle:'short'}).format(new Date(item.created_at))}</time><div><Link href="/artista/perfil">{isEn?'Open my profile':'Abrir o meu perfil'}</Link>{!item.read_at&&<button type="button" disabled={!!busy} onClick={async()=>{setBusy(item.id);setError('');try{const response=await fetch('/api/artist/notifications',{method:'PATCH',headers:{'Content-Type':'application/json'},body:JSON.stringify({id:item.id})});if(!response.ok)throw new Error(isEn?'Could not mark as read.':'Não foi possível marcar como lida.');router.refresh();}catch(error){setError(error instanceof Error?error.message:(isEn?'Connection failed.':'A ligação falhou.'));}finally{setBusy('');}}}>{busy===item.id?(isEn?'Updating…':'A actualizar…'):(isEn?'Mark as read':'Marcar como lida')}</button>}</div></article>)}{error&&<p role="alert">{error}</p>}</section>;
}
