// Country declarations describe the channel, not verified residence or nationality.
export function declaredCountry(country,url){
 const code=typeof country==='string'&&/^[A-Z]{2}$/.test(country)?country:null;
 return code?{country:code,kind:'channel_country',label:'País declarado pelo canal na API oficial',url}:null;
}
export function profileBrazilDeclaration(description,url){
 const match=String(description||'').match(/(?:^|[.!?\n])\s*((?:eu\s+)?(?:moro|vivo)\s+no\s+Brasil)\b/i);
 return match?{country:'BR',kind:'public_profile_declaration',label:'Declaração explícita de residência no perfil público (não verificada independentemente)',quote:match[1],url}:null;
}
export function scopeBrazil(data){
 if(data.demo)return data;
 const all=data.streams||[];
 const eligible=s=>s.countryEvidence?.country==='BR'&&['channel_country','public_profile_declaration'].includes(s.countryEvidence?.kind);
 const sources=(data.sources||[]).map(source=>{const rows=all.filter(s=>s.source===source.name);return {...source,brazilCount:rows.filter(eligible).length,unknownCountryCount:rows.filter(s=>!s.countryEvidence?.country).length,otherCountryCount:rows.filter(s=>s.countryEvidence?.country&&s.countryEvidence.country!=='BR').length,countryPolicy:source.name==='YouTube'?'País BR autodeclarado no canal (channels.snippet.country). Não comprova residência ou nacionalidade.':source.name==='Twitch'?'Sem campo oficial de país. Aceita apenas declaração explícita de residência no Brasil na descrição pública, sem verificação independente.':'A API pública de descoberta não fornece país do streamer. Sem evidência de país, lives ficam fora do radar Brasil.'};});
 return {...data,streams:all.filter(eligible),sources,region:'BR',regionPolicyVersion:1,regionPolicy:'Apenas canais com Brasil declarado na API oficial. Idioma, tags e região da busca não comprovam país. Lives com país desconhecido ou diferente de BR são excluídas do ranking.',excludedUnknownCountry:all.filter(s=>!s.countryEvidence?.country).length,excludedOtherCountry:all.filter(s=>s.countryEvidence?.country&&s.countryEvidence.country!=='BR').length};
}

