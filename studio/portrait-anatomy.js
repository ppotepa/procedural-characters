// Local coordinates are relative to the centre of the frontal portrait.
export function drawFeatures({nose, ears, person, create, layer}) {
  const {face, skin} = person;
  const {wide,noseSize:size,noseLength:length,noseFlip}=person.anatomy;
  const width = (wide ? 1.17 : .96) * (.42 + .65 * size);
  const turn = noseFlip ? -1 : 1;
  nose.replaceChildren();
  nose.setAttribute("transform", `translate(200 370) scale(${turn * width} ${length})`);
  const path = (d, attrs) => create("path", {d, ...attrs});
  const line = {fill:"none", stroke:"#58352d", "stroke-width":3, "stroke-linecap":"round"};
  const shade = {fill:"#5b302c", opacity:.17};
  const light = {fill:"#fff1ce", opacity:.32};
  // Model the planes of the bridge and tip with short contours at the alae.
  nose.append(
    layer(path(wide
      ? "M13 -53 C12 -29 18 -15 25 0 L13 10 Q16 -8 13 -16 Q8 -37 13 -53Z"
      : "M10 -58 C10 -29 17 -16 21 0 L10 8 Q15 -6 11 -18 Q5 -40 10 -58Z",
      shade), "bridge"),
    layer(path("M-8 -47 Q-5 -23 -12 -3 Q-4 -9 -4 -28Z",light),"bridge-glint"),
    path("M-26 16 Q-20 23 -6 24 Q2 34 9 25 Q26 24 29 13 Q11 9 -26 16Z",shade),
    layer(path("M-24 2 Q-15 0 -12 -4 Q1 -13 14 -3 Q18 1 24 2 Q33 10 24 18 Q15 18 6 22 Q0 26 -6 22 Q-15 18 -24 18 Q-33 10 -24 2Z",{fill:skin}),"tip"),
    path("M-24 14 Q-15 9 -7 14 Q1 19 9 13 Q18 8 26 13 Q23 19 13 19 Q5 20 2 24 Q-4 25 -9 20 Q-22 20 -24 14Z", {...shade,opacity:.27}),
    layer(path("M-13 2 Q-5 -7 6 -3 Q10 -1 9 1 Q1 0 -6 5 Q-12 6 -13 2Z", light),"tip-glint"),
    path("M-23 2 Q-32 10 -25 16 M23 2 Q32 11 25 16", {...line,opacity:.62}),
    layer(path("M-22 16 Q-16 9 -8 18 Q-9 20 -14 18 Q-20 18 -22 16 M22 16 Q16 9 8 18 Q9 20 14 18 Q20 18 22 16", {fill:"#492926"}),"nostrils"),
    path("M-5 21 Q0 25 5 21",{...line,opacity:.67})
  );
  for (const [i, ear] of ears.entries()) {
    if (person.hair === "bob") {
      ear.replaceChildren();
      continue;
    }
    const side = i ? 1 : -1;
    const x = 200 + side * (120 + 30 * face.fatness - 6);
    ear.setAttribute("transform", `translate(${x} 326) scale(${side} ${.85 + face.ear.size * .15})`);
    ear.replaceChildren(
      path("M-16 -23 C5 -53 34 -49 30 -18 Q28 0 17 20 C15 39 5 51 -13 42Z",
        {fill:skin,stroke:"#382622","stroke-width":4}),
      path("M3 -21 Q23 -39 21 -12 Q13 -16 10 5 Q16 18 0 22Z", shade),
      path("M6 -20 Q24 -35 20 -10 M11 -4 Q4 5 9 14", {...line,opacity:.5})
    );
  }
}
