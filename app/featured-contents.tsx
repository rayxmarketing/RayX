'use client';
import CountUp from './count-up';
import {featuredContents} from '../lib/data';
import {useI18n} from './i18n';
import Image from 'next/image';

export default function FeaturedContents(){
 const {t,dateLocale}=useI18n();
 return <section className="featured-contents">
  <h2>{t('Conteúdos em destaque')}</h2>
  <p>{t('Resultados totais somados nas quatro redes')}</p>
  <div className="posts">{featuredContents.map(post=><article key={post.title}>
   <div className="featured-image"><Image src={post.image} width={540} height={960} sizes="(max-width: 550px) 100vw, (max-width: 980px) 33vw, 24vw" alt={post.title}/></div>
   <div className="featured-body"><small>{post.format} · {new Date(post.date+'T12:00:00').toLocaleDateString(dateLocale)}</small>
    <h3>{post.title}</h3>
    <div className="featured-total"><strong><CountUp value={post.views}/></strong><span>{t('visualizações')}</span></div>
    <div className="featured-reactions">
     <div><strong><CountUp value={post.likes}/></strong><span>{t('curtidas')}</span></div>
     <div><strong><CountUp value={post.comments}/></strong><span>{t('comentários')}</span></div>
    </div>
   </div>
  </article>)}</div>
 </section>;
}
