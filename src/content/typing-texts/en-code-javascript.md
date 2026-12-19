---
title: JavaScript snippets
language: en
kind: code
code: javascript
citation: Written for CarrickDojo
permission: original, written for CarrickDojo
approver: mentor
volatility: low
status: needs-review
published: false
assisted: true
created: '2026-12-18'
updated: '2026-12-18'
revisions: 1
---

## A function

```javascript
function greet(name) {
  return 'Hello, ' + name + '!';
}
console.log(greet('ninja'));
```

## Loop over a list

```javascript
const robots = ['Sionna', 'Beep', 'Bop'];
for (const robot of robots) {
  console.log(robot);
}
```

## React to a click

```javascript
const button = document.querySelector('button');
button.addEventListener('click', () => {
  alert('You clicked me!');
});
```
