import { useEffect, useRef, type CSSProperties } from 'react';
import { Check, ChevronDown } from 'lucide-react';
import { locales, languageNames, setLocale, trUI, useLocale } from '../../lib/i18n';
import './LanguagePicker.css';
export function LanguagePicker(){
  const locale=useLocale();const menu=useRef<HTMLDetailsElement>(null);
  useEffect(()=>{
    const outside=(event:PointerEvent)=>{if(menu.current?.open&&event.target instanceof Node&&!menu.current.contains(event.target))menu.current.open=false;};
    const escape=(event:KeyboardEvent)=>{if(event.key==='Escape'&&menu.current?.open){event.preventDefault();menu.current.open=false;menu.current.querySelector('summary')?.focus();}};
    document.addEventListener('pointerdown',outside);document.addEventListener('keydown',escape);
    return ()=>{document.removeEventListener('pointerdown',outside);document.removeEventListener('keydown',escape);};
  },[]);
  return <details ref={menu} className="jb-locale-selector" onBlur={event=>{if(event.relatedTarget instanceof Node&&!event.currentTarget.contains(event.relatedTarget))event.currentTarget.open=false;}}>
    <summary className="jb-locale-trigger" aria-label={trUI('Langue')+' : '+languageNames[locale]}>
      <span className="jb-locale-flag" data-flag={locale} aria-hidden="true"/>
      <span className="jb-locale-current">{languageNames[locale]}</span><span className="jb-locale-short">{locale.toUpperCase()}</span>
      <ChevronDown className="jb-locale-chevron" aria-hidden="true"/>
    </summary>
    <div className="jb-locale-menu"><p className="jb-locale-menu-title">{trUI('Langue')}</p><div className="jb-locale-options">{locales.map((lang,i)=><button type="button" className={'jb-locale-option'+(locale===lang?' is-active':'')} key={lang} aria-pressed={locale===lang} style={{'--locale-index':i} as CSSProperties} onClick={()=>{setLocale(lang);if(menu.current){menu.current.open=false;menu.current.querySelector('summary')?.focus();}}}><span className="jb-locale-flag" data-flag={lang} aria-hidden="true"/><span className="jb-locale-option-name">{languageNames[lang]}</span>{locale===lang&&<Check className="jb-locale-check" aria-hidden="true"/>}</button>)}</div></div>
  </details>;
}
