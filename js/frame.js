(function(){
  var boxes=document.querySelectorAll('.shot.has-frame');
  Array.prototype.forEach.call(boxes,function(box){
    var f=box.querySelector('iframe');
    if(!f)return;
    function fit(){
      var cw=box.clientWidth,ch=box.clientHeight;
      if(!cw||!ch)return;
      var w=cw<500?600:(cw<800?900:1280);
      var s=cw/w;
      f.style.width=w+'px';
      f.style.height=(ch/s)+'px';
      f.style.transformOrigin='0 0';
      f.style.transform='scale('+s+')';
    }
    fit();
    if(window.ResizeObserver){new ResizeObserver(fit).observe(box);}
    else{window.addEventListener('resize',fit);}
  });
})();
