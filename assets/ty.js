(function(){
  var plan=document.body.getAttribute("data-plan")||"", base="Olá! Acabei de finalizar meu pedido do Plano "+plan+" da LOUVE.ME 🎶";
  var o=null; try{o=JSON.parse(localStorage.getItem("louveme:pedido")||"null")}catch(e){}
  var msg=base;
  if(o&&o.recipientName){
    msg+="\n\n*Pedido "+o.code+"*"+
      "\nExperiência: "+(o.experience==="kids"?"Kids":"Story")+
      (o.recipient?"\nPara: "+o.recipient:"")+
      "\nNome na letra: "+o.recipientName+(o.pronunciation?" (pronúncia: "+o.pronunciation+")":"")+
      "\nOcasião: "+o.moment+
      (o.aboutPerson?"\nComo é: "+o.aboutPerson:"")+
      "\nHistória: "+o.specialStory+
      (o.feeling?"\nMensagem: "+o.feeling:"")+
      (o.words&&o.words.length?"\nPalavras: "+o.words.join(", "):"")+
      (o.style?"\nEstilo: "+o.style:"")+
      (o.fullName?"\nComprador: "+o.fullName:"")+
      (o.email?"\nE-mail: "+o.email:"")+
      (o.style?"":"\n\n*Para completar* (responda aqui mesmo):\n• Quem é essa pessoa para você?\n• Como se pronuncia o nome?\n• Estilo: louvor emocionante, worship, gospel acústico, piano ou infantil?");
    var c=document.getElementById("code"); c.textContent="Seu pedido: "+o.code; c.hidden=false;
  }
  if(msg.length>1800) msg=msg.slice(0,1797)+"…";
  var wa=document.getElementById("wa");
  wa.href="https://wa.me/5584999588850?text="+encodeURIComponent(msg);
  wa.insertAdjacentHTML("afterbegin",'<svg width="22" height="22" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M12.05 0C5.5 0 .16 5.34.16 11.89c0 2.1.55 4.14 1.59 5.95L.06 24l6.3-1.65a11.88 11.88 0 0 0 5.68 1.45c6.56 0 11.89-5.34 11.89-11.9 0-3.18-1.24-6.16-3.48-8.41A11.82 11.82 0 0 0 12.05 0Zm5.42 14.38c-.3-.15-1.76-.87-2.03-.97-.27-.1-.47-.15-.67.15-.2.3-.77.97-.94 1.16-.17.2-.35.22-.64.08-.3-.15-1.26-.46-2.39-1.48-.88-.79-1.48-1.76-1.65-2.06-.17-.3-.02-.46.13-.6.13-.14.3-.35.45-.52.15-.18.2-.3.3-.5.1-.2.05-.37-.03-.52-.07-.15-.67-1.61-.92-2.2-.24-.58-.48-.5-.67-.51h-.57c-.2 0-.52.07-.79.37-.27.3-1.04 1.02-1.04 2.48s1.07 2.88 1.21 3.07c.15.2 2.1 3.2 5.08 4.49 2.48 1.07 3.57.87 4.2.75.57-.09 1.76-.72 2-1.41.25-.7.25-1.29.18-1.41-.08-.13-.28-.2-.57-.35Z"/></svg>');
  wa.addEventListener("click",function(){try{window.fbq&&fbq("trackCustom","ClickWhatsApp",{plan:plan})}catch(e){}});
})();
