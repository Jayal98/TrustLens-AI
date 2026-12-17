// Deterministic indicators are not a probability or proof of a scam.
export const categories = {
  message: 'Message or email', job: 'Job offer', link: 'Website or link', claim: 'News or claim'
};
const patterns = [
  ['pressure', 'Urgency or pressure', 2, /\b(urgent|immediately|act now|final notice|within \d+ hours?|expires today|limited time|last chance|account (?:will be )?(?:closed|suspended))\b/i, 'Pause rather than responding under pressure.'],
  ['payment', 'Upfront payment request', 4, /\b(?:pay|send|deposit|transfer)\b.{0,48}\b(?:fee|registration|processing|gift cards?|crypto(?:currency)?|bitcoin|deposit)\b|\b(?:registration|processing|training|application) fee\b/i, 'Independently verify the organization before sending money.'],
  ['credentials', 'Sensitive information request', 4, /\b(?:send|share|provide|confirm|verify|enter|reply with)\b.{0,60}\b(?:password|passcode|one[- ]time (?:code|password)|otp|social security|ssn|bank (?:account|details)|card number|pin)\b/i,'Do not disclose passwords, verification codes or sensitive financial details.'],
  ['reward', 'Unsolicited reward or unrealistic pitch', 2, /\b(?:you (?:have |have been )?(?:won|selected)|guaranteed (?:income|profit|returns?)|free money|no experience required|easy money)\b/i, 'Check whether the offer was expected and is documented by the real organization.'],
  ['jobpayment','Potential employment-fee signal',3,/\b(?:job|hired|offer letter|interview|recruiter|employment)\b.{0,100}\b(?:fee|pay first|deposit|gift card|equipment payment)\b/i,'Verify the job posting and recruiter via the company’s official careers site.'],
  ['secrecy','Request for secrecy',3,/\b(?:do not|don't|never) (?:tell|contact|inform|call) (?:anyone|your bank|the police|your family|your employer)\b/i,'Speak to a trusted person or the organization through an independently sourced number.'],
  ['channel','Pressure to move off-platform',1,/\b(?:contact|message|chat|interview)\b.{0,40}\b(?:telegram|whatsapp|signal)\b/i,'Verify the identity on a channel you independently trust.'],
  ['viral','Viral sharing pressure',2,/\b(?:forward to everyone|share before (?:it|they)|they don't want you to know|mainstream media won't tell you|share this with everyone)\b/i,'Find the original source and dated evidence before sharing.']
];
export function analyze(text, category='message') {
  if(typeof text!=='string'||!text.trim()||text.length>6000) throw new Error('Enter 1–6000 characters.');
  if(!Object.hasOwn(categories,category)) throw new Error('Choose a valid category.');
  const signals=[];
  for(const [id,title,weight,re,action] of patterns) if(re.test(text)) signals.push({id,title,weight,action});
  const candidates=text.match(/https?:\/\/[^\s<>"']+|\bwww\.[^\s<>"']+/gi)||[];
  const urls=[];
  for(const raw of [...new Set(candidates)].slice(0,10)) {
    try {
      const u=new URL(raw.startsWith('www.')?'https://'+raw:raw.replace(/[),.;!?]+$/,''));
      const host=u.hostname.toLowerCase();
      const flags=[];
      if(u.protocol==='http:') flags.push('Unencrypted HTTP');
      if(u.username||u.password) flags.push('Embedded login-like text');
      if(host.split('.').some(s=>s.startsWith('xn--'))) flags.push('Internationalized domain: compare carefully');
      if(/^\d+\.\d+\.\d+\.\d+$|^\[.*\]$/.test(host)) flags.push('Raw IP address');
      if(['bit.ly','tinyurl.com','t.co','cutt.ly'].includes(host)) flags.push('Shortened link hides destination');
      if(host.split('.').length>5) flags.push('Many subdomains: inspect registered domain');
      urls.push({host,flags});
    } catch { urls.push({host:'Unparseable link',flags:['Link format could not be parsed']}); }
  }
  if(urls.some(u=>u.flags.length)) signals.push({id:'url',title:'Link structure needs review',weight:2,action:'Do not open the link solely because it looks familiar. Find the official site independently.'});
  if(category==='claim') signals.push({id:'claim',title:'Claim needs independent evidence',weight:0,action:'Look for original reporting, publication date, multiple independent sources and primary evidence.'});
  const points=signals.reduce((sum,s)=>sum+s.weight,0);
  const level=points>=6?'High concern':points>=2?'Needs review':'No strong signals found';
  const checks={
    message:['Contact the named sender using an independently known number or app.','Do not use contact details supplied only in the message.'],
    job:['Find the role on the employer’s official career page.','Check whether the recruiter uses the employer’s legitimate domain.','Do not pay to receive a job or deposit a check for an unverified employer.'],
    link:['Find the legitimate site from a trusted bookmark or independent search.','Compare the actual domain, not just the displayed text.'],
    claim:['Find dated primary evidence and the complete original context.','Compare multiple independent credible sources before sharing.']
  }[category];
  return {category,level,points,signals,urls,checks,disclaimer:'Pattern screening only. These signals do not prove fraud, authenticity or factual accuracy. No links or sources were visited.'};
}
