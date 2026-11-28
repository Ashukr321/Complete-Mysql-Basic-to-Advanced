# Normalization

सीखें ऐसे tables कैसे design करें जो हर तथ्य केवल एक बार store करें, functional dependencies, normal forms और समझदार denormalization के साथ।

## आप क्या सीखेंगे

- Functional dependencies कैसे बताती हैं कि कौन-से columns दूसरे columns तय करते हैं।
- Redundant data से insert, update और delete anomalies क्यों पैदा होती हैं।
- एक बिखरे table को क्रम से 1NF, 2NF, 3NF और BCNF तक कैसे ले जाएँ।
- कब तेज़ reads के लिए जानबूझकर नियम तोड़ना समझदारी है।

## यह क्यों ज़रूरी है

Normalization, DBMS interviews में सबसे ज़्यादा पूछे जाने वाले विषयों में से है, और अच्छा schema design ऐसे data bugs से बचाता है जिन्हें बाद में कोई query ठीक नहीं कर सकती।

## Topics

1. [Functional Dependency](01-functional-dependency.md) — X → Y, Armstrong's axioms, closures और candidate keys खोजना।
2. [Normal Forms](02-normal-forms.md) — anomalies, एक running example के साथ 1NF से BCNF, 4NF/5NF, lossless join।
3. [Denormalization](03-denormalization.md) — read-heavy और reporting workloads के लिए जानबूझकर redundancy, और उसके trade-offs।
