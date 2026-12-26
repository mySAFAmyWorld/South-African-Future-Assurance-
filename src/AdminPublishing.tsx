import { useEffect, useState, type FormEvent } from 'react';
import { supabase } from './lib/supabase';

type Post = { id:string; section_key:string; title:string; body:string; image_urls:string[]; status:'draft'|'published'|'archived'; created_at:string };
type Publication = { id:string; title:string; publication_type:string; summary:string|null; slug:string|null; cover_image_url:string|null; pages:any[]; published:boolean; published_at:string|null; created_at:string };
type Director = { id:string; full_name:string; position:string; biography:string; photo_url:string|null; whatsapp_link:string|null; display_order:number; is_published:boolean; created_at:string };
type Ad = { id:string; advertiser_name:string; title:string; image_url:string|null; target_url:string|null; placement:string; status:string; starts_at:string|null; ends_at:string|null };

const sections = [
  ['home','Home'],['about','About SAFA'],['membership','Membership'],['opportunities','Our Programmes'],
  ['jobs','Jobs & Bursaries'],['education','Education LEAP'],['mentor','Your Mentor'],
  ['league','Development League'],['culture','Arts & Culture'],['events','Events'],
  ['partnerships','Sponsorship & Partners'],['contact','Contact Us']
];

const slugify = (value:string) => value.toLowerCase().trim().replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'') + '-' + Math.random().toString(36).slice(2,7);

export default function AdminPublishing({ publicSlug }: { publicSlug?: string | null }) {
  const [tab,setTab]=useState<'posts'|'magazine'|'newspaper'|'ads'|'directors'>('posts');
  const [posts,setPosts]=useState<Post[]>([]);
  const [publications,setPublications]=useState<Publication[]>([]);
  const [ads,setAds]=useState<Ad[]>([]);
  const [directors,setDirectors]=useState<Director[]>([]);
  const [directorId,setDirectorId]=useState<string|null>(null);
  const [directorName,setDirectorName]=useState('');
  const [directorPosition,setDirectorPosition]=useState('');
  const [directorBio,setDirectorBio]=useState('');
  const [directorWhatsapp,setDirectorWhatsapp]=useState('');
  const [directorOrder,setDirectorOrder]=useState('0');
  const [directorPhoto,setDirectorPhoto]=useState<File|null>(null);
  const [busy,setBusy]=useState(false);
  const [message,setMessage]=useState('');
  const [postId,setPostId]=useState<string|null>(null);
  const [postSection,setPostSection]=useState('home');
  const [postTitle,setPostTitle]=useState('');
  const [postBody,setPostBody]=useState('');
  const [postImages,setPostImages]=useState<File[]>([]);
  const [pubId,setPubId]=useState<string|null>(null);
  const [pubType,setPubType]=useState<'magazine'|'newspaper'>('magazine');
  const [pubTitle,setPubTitle]=useState('');
  const [pubSummary,setPubSummary]=useState('');
  const [coverFile,setCoverFile]=useState<File|null>(null);
  const [pages,setPages]=useState<Array<{heading:string;body:string;file:File|null;imageUrl:string|null}>>([{heading:'Page 1',body:'',file:null,imageUrl:null}]);
  const [adName,setAdName]=useState('');
  const [adTitle,setAdTitle]=useState('');
  const [adUrl,setAdUrl]=useState('');
  const [adPlacement,setAdPlacement]=useState('both');
  const [adFile,setAdFile]=useState<File|null>(null);
  const [editingAd,setEditingAd]=useState<string|null>(null);
  const [reader,setReader]=useState<Publication|null>(null);

  async function refresh(){
    if(!supabase)return;
    const [p,ed,a,d]=await Promise.all([
      supabase.from('safa_content_posts').select('*').order('created_at',{ascending:false}).limit(100),
      supabase.from('publications').select('*').order('created_at',{ascending:false}).limit(100),
      supabase.from('safa_advertisements').select('*').order('created_at',{ascending:false}).limit(100),
      supabase.from('safa_directors').select('*').order('display_order',{ascending:true})
    ]);
    if(p.error)setMessage(p.error.message); else setPosts((p.data||[]) as Post[]);
    if(ed.error)setMessage(ed.error.message); else setPublications((ed.data||[]) as Publication[]);
    if(a.error)setMessage(a.error.message); else setAds((a.data||[]) as Ad[]);
    if(d.error)setMessage(d.error.message); else setDirectors((d.data||[]) as Director[]);
  }
  useEffect(()=>{ if(publicSlug){ loadReader(publicSlug); } else { refresh(); } },[publicSlug]);

  async function loadReader(slug:string){
    if(!supabase)return;
    const [{data,error},{data:activeAds}]=await Promise.all([supabase.from('publications').select('*').eq('slug',slug).eq('published',true).maybeSingle(),supabase.from('safa_advertisements').select('*').eq('status','active')]);
    if(error||!data){setMessage('This publication is not available or has not been published.');return;}
    setAds((activeAds||[]) as Ad[]);setReader(data as Publication);
  }
  async function upload(file:File,folder:string){
    if(!supabase)throw new Error('Database is not connected.');
    if(!['image/jpeg','image/png','image/webp'].includes(file.type))throw new Error('Please use a JPG, PNG or WEBP image.');
    if(file.size>10*1024*1024)throw new Error('Each image must be 10 MB or smaller.');
    const path=folder+'/'+crypto.randomUUID()+'-'+file.name.replace(/[^a-zA-Z0-9._-]/g,'_');
    const {error}=await supabase.storage.from('safa-publications').upload(path,file,{contentType:file.type,upsert:false});
    if(error)throw error;
    return supabase.storage.from('safa-publications').getPublicUrl(path).data.publicUrl;
  }

  async function savePost(e:FormEvent){
    e.preventDefault();if(!supabase)return;setBusy(true);setMessage('');
    try{
      const urls:string[]=[];
      for(const file of postImages)urls.push(await upload(file,'posts'));
      const old=postId?posts.find(p=>p.id===postId):null;
      const payload={section_key:postSection,title:postTitle.trim(),body:postBody.trim(),image_urls:[...(old?.image_urls||[]),...urls],updated_at:new Date().toISOString()};
      const result=postId?await supabase.from('safa_content_posts').update(payload).eq('id',postId):await supabase.from('safa_content_posts').insert({...payload,created_by:(await supabase.auth.getUser()).data.user?.id});
      if(result.error)throw result.error;
      setPostId(null);setPostTitle('');setPostBody('');setPostImages([]);setMessage('Post saved. It is still a draft until you publish it.');await refresh();
    }catch(err){setMessage(err instanceof Error?err.message:'Could not save post.');}finally{setBusy(false);}
  }
  async function changePostStatus(post:Post,status:'published'|'draft'|'archived'){
    if(!supabase)return;
    const {error}=await supabase.from('safa_content_posts').update({status,published_at:status==='published'?new Date().toISOString():null,updated_at:new Date().toISOString()}).eq('id',post.id);
    setMessage(error?.message||'Post status updated.');await refresh();
  }
  async function deletePost(id:string){
    if(!supabase||!window.confirm('Delete this post permanently?'))return;
    const {error}=await supabase.from('safa_content_posts').delete().eq('id',id);setMessage(error?.message||'Post deleted.');await refresh();
  }
  function editPost(post:Post){setPostId(post.id);setPostSection(post.section_key);setPostTitle(post.title);setPostBody(post.body);setPostImages([]);setTab('posts');}

  async function savePublication(e:FormEvent){
    e.preventDefault();if(!supabase)return;setBusy(true);setMessage('');
    try{
      const coverUrl=coverFile?await upload(coverFile,'covers'):publications.find(p=>p.id===pubId)?.cover_image_url||null;
      const prepared=[];
      for(let i=0;i<pages.length;i++){
        const page=pages[i];const imageUrl=page.file?await upload(page.file,'pages'):page.imageUrl;
        prepared.push({heading:page.heading||'Page '+(i+1),body:page.body,image_url:imageUrl});
      }
      const slug=pubId?publications.find(p=>p.id===pubId)?.slug||slugify(pubTitle):slugify(pubTitle);
      const payload={title:pubTitle.trim(),summary:pubSummary.trim()||null,publication_type:pubType,slug,cover_image_url:coverUrl,pages:prepared,updated_at:new Date().toISOString()};
      const result=pubId?await supabase.from('publications').update(payload).eq('id',pubId):await supabase.from('publications').insert({...payload,created_by:(await supabase.auth.getUser()).data.user?.id});
      if(result.error)throw result.error;
      setPubId(null);setPubTitle('');setPubSummary('');setCoverFile(null);setPages([{heading:'Page 1',body:'',file:null,imageUrl:null}]);setMessage('Publication draft saved. Publish it when it is ready.');await refresh();
    }catch(err){setMessage(err instanceof Error?err.message:'Could not save publication.');}finally{setBusy(false);}
  }
  async function setPublicationPublished(pub:Publication,published:boolean){
    if(!supabase)return;
    const {error}=await supabase.from('publications').update({published,published_at:published?new Date().toISOString():null,updated_at:new Date().toISOString()}).eq('id',pub.id);
    setMessage(error?.message|| (published?'Publication published. Share its link below.':'Publication returned to draft.'));await refresh();
  }
  async function deletePublication(id:string){
    if(!supabase||!window.confirm('Delete this publication permanently?'))return;
    const {error}=await supabase.from('publications').delete().eq('id',id);setMessage(error?.message||'Publication deleted.');await refresh();
  }
  function editPublication(pub:Publication){
    setPubId(pub.id);setPubType(pub.publication_type==='newspaper'?'newspaper':'magazine');setPubTitle(pub.title);setPubSummary(pub.summary||'');setCoverFile(null);
    setPages((pub.pages||[]).map((p:any)=>({heading:p.heading||'',body:p.body||'',file:null,imageUrl:p.image_url||null})).length?(pub.pages||[]).map((p:any)=>({heading:p.heading||'',body:p.body||'',file:null,imageUrl:p.image_url||null})):[{heading:'Page 1',body:'',file:null,imageUrl:null}]);
    setTab(pub.publication_type==='newspaper'?'newspaper':'magazine');
  }

  async function saveAd(e:FormEvent){
    e.preventDefault();if(!supabase)return;setBusy(true);setMessage('');
    try{
      const imageUrl=adFile?await upload(adFile,'ads'):ads.find(a=>a.id===editingAd)?.image_url||null;
      const payload={advertiser_name:adName.trim(),title:adTitle.trim(),target_url:adUrl.trim()||null,placement:adPlacement,image_url:imageUrl,status:'active',updated_at:new Date().toISOString()};
      const result=editingAd?await supabase.from('safa_advertisements').update(payload).eq('id',editingAd):await supabase.from('safa_advertisements').insert({...payload,created_by:(await supabase.auth.getUser()).data.user?.id});
      if(result.error)throw result.error;
      setAdName('');setAdTitle('');setAdUrl('');setAdFile(null);setEditingAd(null);setMessage('Advertisement saved.');await refresh();
    }catch(err){setMessage(err instanceof Error?err.message:'Could not save advertisement.');}finally{setBusy(false);}
  }
  async function updateAdStatus(ad:Ad,status:string){
    if(!supabase)return;const {error}=await supabase.from('safa_advertisements').update({status,updated_at:new Date().toISOString()}).eq('id',ad.id);setMessage(error?.message||'Advertisement updated.');await refresh();
  }
  async function deleteAd(id:string){
    if(!supabase||!window.confirm('Delete this advertisement?'))return;const {error}=await supabase.from('safa_advertisements').delete().eq('id',id);setMessage(error?.message||'Advertisement deleted.');await refresh();
  }

  const shareUrl=(slug:string)=>window.location.origin+window.location.pathname+'?publication='+encodeURIComponent(slug);
  if(publicSlug){
    if(!reader)return <main className="publication-reader"><p>{message||'Loading publication…'}</p></main>;
    return <main className="publication-reader">
      <header><a href={window.location.pathname}>MY SAFA MY WORLD</a><span>{reader.publication_type.toUpperCase()}</span></header>
      {reader.cover_image_url&&<img className="publication-cover" src={reader.cover_image_url} alt={reader.title+' cover'}/>}
      <h1>{reader.title}</h1>{reader.summary&&<p className="publication-summary">{reader.summary}</p>}
      <div className="publication-reader-ad"><strong>Advertising supports SAFA</strong><p>Support the organisations advertising in this edition.</p>{ads.filter(a=>a.status==='active'&&(a.placement==='all'||a.placement==='both'||a.placement===reader.publication_type)).slice(0,2).map(a=><a key={a.id} href={a.target_url||'#'} target="_blank" rel="noreferrer">{a.image_url&&<img src={a.image_url} alt={a.advertiser_name}/>}<span>{a.title} · {a.advertiser_name}</span></a>)}</div>
      {(reader.pages||[]).map((p:any,i)=><article className="publication-page" key={i}><p className="eyebrow">PAGE {i+1}</p><h2>{p.heading}</h2>{p.image_url&&<img src={p.image_url} alt={p.heading}/>}<p>{p.body}</p></article>)}
      <footer>Published by African Future Assurance · MY SAFA MY WORLD</footer>
    </main>;
  }

  return <section className="admin-list safa-publishing">
    <div className="admin-list-head"><div><p className="eyebrow blue">SAFA MEDIA & PUBLISHING</p><h2>Content and publication studio</h2><p className="small-note">Create, edit, save drafts and publish from this dashboard.</p></div></div>
    {message&&<p className="form-feedback" role="status">{message}</p>}
    <nav className="publishing-tabs">
      <button className={tab==='posts'?'selected':''} onClick={()=>setTab('posts')}>Website feeds</button>
      <button className={tab==='magazine'?'selected':''} onClick={()=>{setPubType('magazine');setTab('magazine');}}>Magazine studio</button>
      <button className={tab==='newspaper'?'selected':''} onClick={()=>{setPubType('newspaper');setTab('newspaper');}}>Newspaper studio</button>
      <button className={tab==='ads'?'selected':''} onClick={()=>setTab('ads')}>Advertising</button>
      <button className={tab==='directors'?'selected':''} onClick={()=>setTab('directors')}>Know Your Directors</button>
    </nav>

    {tab==='posts'&&<>
      <form className="application-card publishing-form" onSubmit={savePost}>
        <h3>{postId?'Edit website post':'Write a website post'}</h3>
        <label>Website section<select value={postSection} onChange={e=>setPostSection(e.target.value)}>{sections.map(([key,label])=><option key={key} value={key}>{label}</option>)}</select></label>
        <label>Post title<input value={postTitle} onChange={e=>setPostTitle(e.target.value)} required/></label>
        <label>Write your post<textarea rows={6} value={postBody} onChange={e=>setPostBody(e.target.value)} required placeholder="Write the update, announcement or story…"/></label>
        <label>Add pictures<input type="file" accept="image/png,image/jpeg,image/webp" multiple onChange={e=>setPostImages(Array.from(e.target.files||[]))}/></label>
        <p className="small-note">Images upload securely to SAFA's public media library when you save. Posts remain drafts until published.</p>
        <div className="publishing-actions"><button className="button button-primary" disabled={busy}>{busy?'Saving…':'Save draft'}</button>{postId&&<button type="button" className="account-back" onClick={()=>{setPostId(null);setPostTitle('');setPostBody('');}}>Cancel edit</button>}</div>
      </form>
      <h3>Manage website feeds</h3>
      {posts.length===0?<p className="empty-state">No posts yet. Create your first post above.</p>:posts.map(post=><article className="message-row publishing-row" key={post.id}><div><strong>{post.title}</strong><span>{sections.find(s=>s[0]===post.section_key)?.[1]||post.section_key} · {post.status} · {new Date(post.created_at).toLocaleDateString()}</span><p>{post.body.slice(0,180)}</p>{post.image_urls?.length>0&&<small>{post.image_urls.length} image(s)</small>}</div><div className="publishing-actions"><button onClick={()=>editPost(post)}>Edit</button>{post.status==='published'?<button onClick={()=>changePostStatus(post,'draft')}>Unpublish</button>:<button onClick={()=>changePostStatus(post,'published')}>Publish</button>}<button onClick={()=>deletePost(post.id)}>Delete</button></div></article>)}
    </>}

    {(tab==='magazine'||tab==='newspaper')&&<>
      <form className="application-card publishing-form" onSubmit={savePublication}>
        <h3>{pubId?'Edit publication':tab==='magazine'?'Create a magazine edition':'Create a newspaper edition'}</h3>
        <label>Edition title<input value={pubTitle} onChange={e=>setPubTitle(e.target.value)} required placeholder={tab==='magazine'?'SAFA Youth Magazine – Issue 1':'SAFA Community Newspaper – Edition 1'}/></label>
        <label>Cover story / short introduction<textarea rows={3} value={pubSummary} onChange={e=>setPubSummary(e.target.value)}/></label>
        <label>Cover photo<input type="file" accept="image/png,image/jpeg,image/webp" onChange={e=>setCoverFile(e.target.files?.[0]||null)}/></label>
        <div className="publication-page-editor"><h4>Pages</h4>{pages.map((page,i)=><article key={i} className="publication-page-form"><div className="publishing-actions"><strong>Page {i+1}</strong><button type="button" onClick={()=>setPages(old=>old.filter((_,n)=>n!==i))} disabled={pages.length===1}>Remove page</button></div><label>Page heading<input value={page.heading} onChange={e=>setPages(old=>old.map((p,n)=>n===i?{...p,heading:e.target.value}:p))}/></label><label>Page text<textarea rows={7} value={page.body} onChange={e=>setPages(old=>old.map((p,n)=>n===i?{...p,body:e.target.value}:p))}/></label><label>Picture for this page<input type="file" accept="image/png,image/jpeg,image/webp" onChange={e=>setPages(old=>old.map((p,n)=>n===i?{...p,file:e.target.files?.[0]||null}:p))}/></label>{page.imageUrl&&<img className="page-image-preview" src={page.imageUrl} alt="Existing page image"/>}</article>)}</div>
        <button type="button" className="account-back" onClick={()=>setPages(old=>[...old,{heading:'Page '+(old.length+1),body:'',file:null,imageUrl:null}])}>+ Add another page</button>
        <div className="publishing-actions"><button className="button button-primary" disabled={busy}>{busy?'Saving…':'Save publication draft'}</button>{pubId&&<button type="button" className="account-back" onClick={()=>{setPubId(null);setPubTitle('');setPubSummary('');setPages([{heading:'Page 1',body:'',file:null,imageUrl:null}]);}}>New edition</button>}</div>
      </form>
      <h3>Saved {tab==='magazine'?'magazines':'newspapers'}</h3>
      {publications.filter(p=>p.publication_type===tab).map(pub=><article className="message-row publishing-row" key={pub.id}><div><strong>{pub.title}</strong><span>{pub.published?'Published':'Draft'} · {(pub.pages||[]).length} pages</span>{pub.published&&pub.slug&&<a href={shareUrl(pub.slug)} target="_blank" rel="noreferrer">Open share link ↗</a>}</div><div className="publishing-actions"><button onClick={()=>editPublication(pub)}>Edit</button><button onClick={()=>setPublicationPublished(pub,!pub.published)}>{pub.published?'Unpublish':'Publish'}</button>{pub.published&&pub.slug&&<button onClick={()=>navigator.clipboard?.writeText(shareUrl(pub.slug!))}>Copy link</button>}<button onClick={()=>deletePublication(pub.id)}>Delete</button></div></article>)}
    </>}


    {tab==='directors'&&<>
      <form className="application-card publishing-form" onSubmit={async e=>{
        e.preventDefault();if(!supabase)return;setBusy(true);setMessage('');
        try{
          const existing=directorId?directors.find(d=>d.id===directorId):null;
          const photoUrl=directorPhoto?await upload(directorPhoto,'directors'):existing?.photo_url||null;
          const payload={full_name:directorName.trim(),position:directorPosition.trim(),biography:directorBio.trim(),whatsapp_link:directorWhatsapp.trim()||null,display_order:Number(directorOrder)||0,photo_url:photoUrl,updated_at:new Date().toISOString()};
          const result=directorId?await supabase.from('safa_directors').update(payload).eq('id',directorId):await supabase.from('safa_directors').insert({...payload,created_by:(await supabase.auth.getUser()).data.user?.id});
          if(result.error)throw result.error;
          setDirectorId(null);setDirectorName('');setDirectorPosition('');setDirectorBio('');setDirectorWhatsapp('');setDirectorOrder('0');setDirectorPhoto(null);setMessage('Director profile saved. Publish it to show it on the website.');await refresh();
        }catch(err){setMessage(err instanceof Error?err.message:'Could not save director profile.');}finally{setBusy(false);}
      }}>
        <h3>{directorId?'Edit director profile':'Add a director'}</h3>
        <label>Full name<input value={directorName} onChange={e=>setDirectorName(e.target.value)} required/></label>
        <label>Position / title<input value={directorPosition} onChange={e=>setDirectorPosition(e.target.value)} required placeholder="e.g. Chairperson"/></label>
        <label>Short biography<textarea rows={5} value={directorBio} onChange={e=>setDirectorBio(e.target.value)} required/></label>
        <label>Professional photo<input type="file" accept="image/png,image/jpeg,image/webp" onChange={e=>setDirectorPhoto(e.target.files?.[0]||null)}/></label>
        <label>WhatsApp chat link (number will not be displayed)<input type="url" value={directorWhatsapp} onChange={e=>setDirectorWhatsapp(e.target.value)} placeholder="https://wa.me/27…"/></label>
        <label>Display order<input type="number" value={directorOrder} onChange={e=>setDirectorOrder(e.target.value)}/></label>
        <div className="publishing-actions"><button className="button button-primary" disabled={busy}>{busy?'Saving…':'Save director'}</button>{directorId&&<button type="button" onClick={()=>{setDirectorId(null);setDirectorName('');setDirectorPosition('');setDirectorBio('');setDirectorWhatsapp('');setDirectorPhoto(null);}}>Cancel</button>}</div>
      </form>
      <h3>Manage directors</h3>
      {directors.length===0?<p className="empty-state">No directors added yet.</p>:directors.map(d=><article className="message-row publishing-row" key={d.id}>{d.photo_url&&<img className="director-admin-photo" src={d.photo_url} alt={d.full_name}/>}<div><strong>{d.full_name}</strong><span>{d.position} · {d.is_published?'Published':'Hidden'} · order {d.display_order}</span><p>{d.biography}</p></div><div className="publishing-actions"><button onClick={()=>{setDirectorId(d.id);setDirectorName(d.full_name);setDirectorPosition(d.position);setDirectorBio(d.biography);setDirectorWhatsapp(d.whatsapp_link||'');setDirectorOrder(String(d.display_order));setDirectorPhoto(null);}}>Edit</button><button onClick={async()=>{const {error}=await supabase!.from('safa_directors').update({is_published:!d.is_published,updated_at:new Date().toISOString()}).eq('id',d.id);setMessage(error?.message||'Director visibility updated.');await refresh();}}>{d.is_published?'Hide':'Publish'}</button><button onClick={async()=>{if(!window.confirm('Delete this director profile?'))return;const {error}=await supabase!.from('safa_directors').delete().eq('id',d.id);setMessage(error?.message||'Director deleted.');await refresh();}}>Delete</button></div></article>)}
    </>}

    {tab==='ads'&&<>
      <div className="publishing-ad-note"><strong>Advertising control</strong><p>Add sponsor banners and choose whether they appear in magazines, newspapers or both. These are direct sponsor placements; automatic ad-network revenue and rewarded video ads need a separate approved provider integration.</p></div>
      <form className="application-card publishing-form" onSubmit={saveAd}>
        <h3>{editingAd?'Edit advertisement':'Add an advertiser'}</h3>
        <label>Advertiser / business name<input value={adName} onChange={e=>setAdName(e.target.value)} required/></label>
        <label>Advert headline<input value={adTitle} onChange={e=>setAdTitle(e.target.value)} required/></label>
        <label>Website / destination link<input type="url" value={adUrl} onChange={e=>setAdUrl(e.target.value)} placeholder="https://…"/></label>
        <label>Where should it appear?<select value={adPlacement} onChange={e=>setAdPlacement(e.target.value)}><option value="both">Magazine and newspaper</option><option value="magazine">Magazine only</option><option value="newspaper">Newspaper only</option><option value="all">All publications</option></select></label>
        <label>Advert image<input type="file" accept="image/png,image/jpeg,image/webp" onChange={e=>setAdFile(e.target.files?.[0]||null)}/></label>
        <button className="button button-primary" disabled={busy}>{busy?'Saving…':'Save advertisement'}</button>
      </form>
      <h3>Advertisers and campaigns</h3>
      {ads.map(ad=><article className="message-row publishing-row" key={ad.id}><div><strong>{ad.title}</strong><span>{ad.advertiser_name} · {ad.placement} · {ad.status}</span>{ad.target_url&&<a href={ad.target_url} target="_blank" rel="noreferrer">Advert link ↗</a>}</div><div className="publishing-actions"><button onClick={()=>{setEditingAd(ad.id);setAdName(ad.advertiser_name);setAdTitle(ad.title);setAdUrl(ad.target_url||'');setAdPlacement(ad.placement);}}>Edit</button><button onClick={()=>updateAdStatus(ad,ad.status==='active'?'paused':'active')}>{ad.status==='active'?'Pause':'Activate'}</button><button onClick={()=>deleteAd(ad.id)}>Delete</button></div></article>)}
    </>}
  </section>;
}


export function PublicSectionFeed({sectionKey}:{sectionKey:string}) {
  const [items,setItems]=useState<Post[]>([]);
  useEffect(()=>{
    let active=true;
    if(!supabase)return;
    supabase.from('safa_content_posts').select('*').eq('section_key',sectionKey).eq('status','published').order('published_at',{ascending:false}).limit(12)
      .then(({data})=>{if(active)setItems((data||[]) as Post[]);});
    return ()=>{active=false;};
  },[sectionKey]);
  if(!items.length)return null;
  return <div className="safa-public-section-feed"><p className="eyebrow blue">LATEST SAFA UPDATES</p><div className="safa-public-post-grid">{items.map(post=><article key={post.id}><h3>{post.title}</h3><p>{post.body}</p>{post.image_urls?.map((url,i)=><img key={i} src={url} alt={post.title+' photo '+(i+1)}/>)}</article>)}</div></div>;
}


export function PublicDirectors({ preview = false }: { preview?: boolean }) {
  const [items,setItems]=useState<Director[]>([]);
  useEffect(()=>{
    let active=true;
    if(!supabase)return;
    supabase.from('safa_directors').select('id,full_name,position,biography,photo_url,whatsapp_link,display_order,is_published,created_at').eq('is_published',true).order('display_order',{ascending:true})
      .then(({data})=>{if(active)setItems((data||[]) as Director[]);});
    return ()=>{active=false;};
  },[]);
  if(!items.length)return null;
  const shown=preview?items.slice(0,3):items;
  return <section className={preview?'directors-preview':'directors-directory'} id={preview?'home-directors':'know-your-directors'}>
    <div className="section-kicker">SAFA LEADERSHIP <span>{preview?'01':'02'}</span></div>
    <div className="directors-heading"><div><h2>{preview?'Meet our directors':'Know Your Directors'}</h2><p>Meet the people serving and guiding African Future Assurance.</p></div>{preview&&<a className="under-link" href="?section=directors">Know your directors →</a>}</div>
    <div className="directors-grid">{shown.map(person=><article className="director-card" key={person.id}>
      {person.photo_url?<img src={person.photo_url} alt={person.full_name}/>:<div className="director-placeholder">{person.full_name.split(/\s+/).map(x=>x[0]).slice(0,2).join('').toUpperCase()}</div>}
      <div className="director-card-copy"><p className="eyebrow blue">{person.position}</p><h3>{person.full_name}</h3><p>{person.biography}</p>{person.whatsapp_link&&<a className="director-whatsapp" href={person.whatsapp_link} target="_blank" rel="noopener noreferrer">WhatsApp me ↗</a>}</div>
    </article>)}</div>
  </section>;
}
