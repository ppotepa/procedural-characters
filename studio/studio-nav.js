// Share the same navigation on file:// while retaining the links whose
// hashes the individual editors update as the user changes a scene.
{
  const header=document.querySelector("header");
  const pages=[
    ["sculpt","Portret"],["styles","Styl"],["expressions","Mimika"],
    ["conversation","Dialog"],["index","Sylwetki"]
  ];
  const current=location.pathname.split("/").pop() || "index.html";
  const nav=document.createElement("nav");
  nav.setAttribute("aria-label","Narzędzia postaci");
  for(const [key,name] of pages) {
    const file=key+".html";
    const a=header.querySelector('a[href^="'+file+'"]') || document.createElement("a");
    if(!a.hasAttribute("href")) a.href=file;
    a.dataset.page=key;
    a.removeAttribute("style");
    a.textContent=name;
    if(file===current) {
      a.setAttribute("aria-current","page");
      a.removeAttribute("href");
    }
    nav.append(a);
  }
  const brand=document.createElement("div");
  brand.className="brand";
  brand.innerHTML='<b>PROCEDURAL <em>CHARACTERS</em></b><span>Studio</span>';
  const title=header.querySelector("h1"),description=header.querySelector("p");
  const row=document.createElement("div");
  row.className="studio-title";
  row.append(title);
  if(description) row.append(description);
  header.className="studio-nav";
  header.replaceChildren(brand,nav);
  header.after(row);
}
