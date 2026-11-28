# Normalization

Seekho aise tables kaise design karein jo har fact ek hi baar store karein, functional dependencies, normal forms aur smart denormalization ke saath.

## Aap kya seekhoge

- Functional dependencies kaise batati hain ki kaunse columns doosre columns decide karte hain.
- Redundant data insert, update aur delete anomalies kyun paida karta hai.
- Ek messy table ko step by step 1NF, 2NF, 3NF aur BCNF tak kaise le jaayein.
- Kab fast reads ke liye jaan-boojh kar rules todna samajhdari hai.

## Ye kyun important hai

Normalization DBMS interviews ke sabse zyada puche jaane wale topics mein se hai, aur achha schema design aise data bugs se bachata hai jo baad mein koi query theek nahi kar sakti.

## Topics

1. [Functional Dependency](01-functional-dependency.md) — X → Y, Armstrong's axioms, closures aur candidate keys dhundna.
2. [Normal Forms](02-normal-forms.md) — anomalies, ek running example ke saath 1NF se BCNF, 4NF/5NF, lossless join.
3. [Denormalization](03-denormalization.md) — read-heavy aur reporting workloads ke liye deliberate redundancy, aur uske trade-offs.
