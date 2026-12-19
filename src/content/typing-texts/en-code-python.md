---
title: Python snippets
language: en
kind: code
code: python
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

```python
def greet(name):
    return "Hello, " + name + "!"

print(greet("ninja"))
```

## Loop over a list

```python
robots = ["Sionna", "Beep", "Bop"]
for robot in robots:
    print(robot)
```

## Guess the number

```python
secret = 7
guess = int(input("Guess: "))
if guess == secret:
    print("You got it!")
else:
    print("Try again")
```
