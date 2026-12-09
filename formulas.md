# Mathematical & Biophysical Formulas Guide (Hinglish)

Yeh document hamare LabelX codebase me use hue sabhi mathematical equations, scientific biophysics models, aur deterministic logic rules ko detailed Hinglish me explain karta hai. Har formula ke saath yeh bataya gaya hai ki code me kahan implement hai aur BTP viva me examiner ko kya bolna hai.

---

## 1. Potts-Guy Quantitative Dermal Permeability Model

### Formula:
$$
\log K_p = -2.7 + 0.71 \cdot \log P - 0.0061 \cdot MW
$$

### Terms Ka Matlab:
* **$K_p$**: Dermal permeability coefficient (unit: $\text{cm/hr}$). Yeh batata hai ki molecule skin ke lipid layers ko cross karke andar kitni speed se ghusta hai.
* **$\log P$**: Octanol-water partition coefficient. Yeh chemical ki lipophilicity (oil me dissolve hone ki capacity) naapta hai. Positive $\log P$ ka matlab molecule fatty skin barrier me easily ghulta hai.
* **$MW$**: Molecular weight in Daltons ($\text{g/mol}$).

### Code Me Kahan Hai?
* **File**: `backend/src/tools/mcp_tools.py` aur `backend/src/rules/rules_engine.py`

### Viva Me Examiner Kya Poochega?
* **Examiner**: "Aapne skin permeability kaise calculate ki?"
* **Aapka Answer**: "Sir, humne peer-reviewed **Potts-Guy Quantitative Structure-Activity Relationship (QSAR)** model use kiya hai. Yeh formula molecule ke molecular weight ($MW$) aur lipophilicity ($\log P$) ko use karke logarithmic permeability coefficient ($\log K_p$) nikaalta hai. Isse humein pata chalta hai ki koi chemical skin surface par hi rahega ya deep tissue me absorb hoga."

---

## 2. Fickian Transdermal Diffusion Kinetics

### Formulas:

1. **Stratum Corneum Diffusivity ($D_{sc}$)**:
$$
\log_{10}(D_{sc}) = -9.2 - 0.0035 \cdot MW \quad [\text{cm}^2/\text{s}]
$$

2. **Diffusion Lag Time ($t_{\text{lag}}$)**:
$$
t_{\text{lag}} = \frac{h^2}{6 \cdot D_{sc}} \quad [\text{hours}]
$$
*(where standard human stratum corneum thickness $h \approx 15\,\mu\text{m}$)*

3. **Steady-State Flux ($J_{ss}$)**:
$$
J_{ss} = K_p \cdot C_v \quad [\mu\text{g}/\text{cm}^2/\text{hr}]
$$
*(where $C_v$ is formulation donor concentration)*

4. **24-Hour Cumulative Mass Permeated ($Q(t)$)**:
$$
Q(t) = \max\left(0, \, J_{ss} \cdot (t - t_{\text{lag}})\right) \quad [\mu\text{g}/\text{cm}^2]
$$

### Terms Ka Matlab:
* **$D_{sc}$**: Skin ke outer barrier (stratum corneum) ke andar diffusion rate.
* **$t_{\text{lag}}$**: Lag time—kitne ghante lagte hain molecule ko skin barrier cross karke viable blood flow/epidermis tak pahunchne me.
* **$J_{ss}$**: Steady state flux—per square centimeter skin par per hour kitne microgram active compound penetrate hota hai.
* **$Q(t)$**: Cumulative mass—24 ghante ke andar total kitna chemical body ke andar absorb hua.

### Code Me Kahan Hai?
* **Frontend**: `frontend/components/LabelX/diffusion-kinetics.tsx` (SVG curve rendering)
* **Backend**: `backend/src/rules/rules_engine.py`

### Viva Me Examiner Kya Poochega?
* **Examiner**: "Lag time aur Steady-state flux me kya relation hai?"
* **Aapka Answer**: "Sir, Fick's Second Law ke according, jab tak diffusion lag time ($t_{\text{lag}}$) poora nahi hota, tab tak chemical viable tissue me nahi pahunchta ($Q(t) = 0$). Lag time ke baad steady-state flux ($J_{ss}$) establish hota hai aur absorption linearly badhti hai."

---

## 3. Bos-Marcus 500-Dalton Molecular Cutoff Rule

### Rule Logic:
$$
\text{Bio-Absorption Potential} = 
\begin{cases} 
\text{High Bioavailable Penetration} & \text{if } MW < 500\text{ Da} \text{ and } TPSA \le 140\text{ \AA}^2 \\ 
\text{Surface Film Former Only} & \text{if } MW \ge 500\text{ Da} \text{ or } TPSA > 140\text{ \AA}^2 
\end{cases}
$$

### Terms Ka Matlab:
* **$500\text{ Da}$ Rule**: Dermatology me Bos & Marcus (2000) ka established scientific rule hai. 500 Daltons se bada molecule healthy human skin ko passively penetrate nahi kar sakta.
* **$TPSA$**: Topological Polar Surface Area ($\text{\AA}^2$). Agar TPSA 140 se zyada ho, toh molecule hydrophobic lipid membrane ko cross nahi kar pata.

### Viva Me Examiner Kya Poochega?
* **Examiner**: "Hyaluronic acid ya Collagen skin me andar kyun nahi jaate?"
* **Aapka Answer**: "Sir, Collagen aur high-molecular weight Hyaluronic Acid ka molecular weight 50,000 se 100,000 Daltons hota hai, jo 500 Da cutoff se hazaron guna bada hai. Isliye Bos-Marcus rule ke according yeh sirf skin surface par hydration film banate hain, deep skin me penetrate nahi karte."

---

## 4. Optical Circularity Metric (Contour Analysis)

### Formula:
$$
C = \frac{4 \pi \cdot \text{Area}}{\text{Perimeter}^2}
$$

### Terms Ka Matlab:
* **$C$**: Circularity value.
* Ideal mathematical circle ke liye $C = 1.0$.
* Square ke liye $C \approx 0.785$.
* Triangle ke liye $C \approx 0.60$.
* Hamare project me statutory Indian Vegetarian Green Dot symbol ko verify karne ke liye hum check karte hain:
$$
0.75 \le C \le 1.25
$$
Agar contour circularity is range me aati hai aur color green hai, toh yeh certified Vegetarian seal confirm karta hai.

### Code Me Kahan Hai?
* **File**: `backend/src/services/image_enhancer.py` (Function: `detect_statutory_stamps`)

### Viva Me Examiner Kya Poochega?
* **Examiner**: "Aapne FSSAI green dot circle kaise detect kiya bina deep learning model train kiye?"
* **Aapka Answer**: "Sir, humne pure computational geometry use ki hai. Color masking ke baad contours nikaal kar $C = \frac{4\pi \cdot \text{Area}}{\text{Perimeter}^2}$ calculate karte hain. Agar circularity $1.0 \pm 0.25$ ke andar aati hai, toh geometric confirmation ho jata hai ki yeh round green dot hai, triangle ya square nahi."

---

## 5. Laplacian Image Sharpness Variance

### Formula:
$$
\text{Sharpness Score} = \text{Var}(\nabla^2 I) = \frac{1}{N} \sum_{x,y} \left(\nabla^2 I(x,y) - \mu\right)^2
$$

### Terms Ka Matlab:
* **$\nabla^2 I$**: Image ka discrete 2D Laplacian operator (second derivative).
* Image me jahan edges sharp hote hain, wahan Laplacian ka variance bohot high hota hai.
* Agar image blurry ya out-of-focus ho, toh edges smooth ho jaate hain aur variance drastically drop ho jata hai.
* **Threshold**: Agar Sharpness $< 100$ hai, toh image blurry maani jaati hai aur system automatic unsharp masking apply karta hai.

### Code Me Kahan Hai?
* **File**: `backend/src/services/image_enhancer.py` (Function: `calculate_sharpness_score`)

---

## 6. UK FSA / WHO Reference Intake Percentage

### Formula:
$$
\text{RI}\% = \left( \frac{\text{Nutrient Value per 100g}}{\text{Daily Reference Intake Standard}} \right) \times 100
$$

### Official Daily Reference Intakes ($\text{RI}$):
* Energy: $2000\text{ kcal}$
* Total Fat: $70\text{ g}$
* Saturated Fat: $20\text{ g}$
* Sugars: $90\text{ g}$
* Salt: $6\text{ g}$ (equivalent to $2.4\text{ g}$ Sodium)

### Traffic Light Thresholds (Solids):
* **Sugar**: $\le 5.0\text{g}$ (Green), $> 5.0\text{g} \text{ to } 22.5\text{g}$ (Amber), $> 22.5\text{g}$ (Red)
* **Fat**: $\le 3.0\text{g}$ (Green), $> 3.0\text{g} \text{ to } 17.5\text{g}$ (Amber), $> 17.5\text{g}$ (Red)
* **Saturated Fat**: $\le 1.5\text{g}$ (Green), $> 1.5\text{g} \text{ to } 5.0\text{g}$ (Amber), $> 5.0\text{g}$ (Red)
* **Salt**: $\le 0.3\text{g}$ (Green), $> 0.3\text{g} \text{ to } 1.5\text{g}$ (Amber), $> 1.5\text{g}$ (Red)

### Code Me Kahan Hai?
* **File**: `backend/src/services/traffic_light_engine.py`

---

## 7. FSSAI Descending Ingredient Volume Order Rule

### Mathematical Principle:
Food regulations (FSSAI, US FDA 21 CFR 101.4) ke according, manufacturers ko ingredients **descending order of ingoing weight** me likhne hote hain:

$$
w_1 \ge w_2 \ge w_3 \ge w_4 \ge \dots \ge w_n, \quad \text{where} \quad \sum_{i=1}^n w_i = 1.0
$$

Empirical Zipfian / Pareto distribution ke mutaabiq, packaged foods ke **pehle 3 ingredients hi pure product ka 70% se 85% mass banate hain**:

$$
\sum_{i=1}^3 w_i \approx 0.70 \text{ to } 0.85
$$

### Code Logic:
Agar position $i \in \{1, 2, 3\}$ par Sugar, Refined Palm Oil, ya Refined Wheat Flour (Maida) detected hota hai, toh system product ko immediately classify karta hai:
$$
\text{Classification} = \text{"High-Risk Industrial Base (Over 70\% processed filler)"}
$$

### Code Me Kahan Hai?
* **File**: `backend/src/services/label_padhega_engine.py` (Function: `analyze_ingredient_hierarchy`)

---

## 8. Biometric Risk Index (Body Mass Index)

### Formula:
$$
\text{BMI} = \frac{\text{Weight (kg)}}{\left(\text{Height (m)}\right)^2}
$$

### Vulnerability Adjustment:
* $\text{BMI} \ge 25.0$ (Overweight / Obese): Glycemic penalty multiplier $1.3\times$ apply hota hai high sugar aur maltodextrin additives par.
* $\text{BMI} < 18.5$ (Underweight): Essential macro-nutrient balance check trigger hota hai.

---

## 9. Chemical Incompatibility Hazard Equations (Household Disinfectants)

Jab household cleaners mix hote hain, toh yeh deterministic chemical reactions release hoti hain:

1. **Bleach + Acidic Toilet Cleaner (Chlorine Gas Release)**:
$$
\text{NaClO} + 2\text{HCl} \longrightarrow \text{Cl}_2 \uparrow + \text{H}_2\text{O} + \text{NaCl}
$$
* *Risk*: $\text{Cl}_2$ gas lungs ke moisture ke saath mil kar hydrochloric acid banati hai, jo severe pulmonary edema cause karti hai.

2. **Bleach + Ammonia Cleaner (Toxic Chloramines Release)**:
$$
\text{NaClO} + \text{NH}_3 \longrightarrow \text{NH}_2\text{Cl} \uparrow + \text{NaOH}
$$
* *Risk*: Monochloramine vapors severe respiratory irritation aur chemical pneumonia cause karte hain.

3. **Hydrogen Peroxide + Vinegar (Corrosive Peracetic Acid)**:
$$
\text{H}_2\text{O}_2 + \text{CH}_3\text{COOH} \rightleftharpoons \text{CH}_3\text{COOOH} + \text{H}_2\text{O}
$$
* *Risk*: Highly corrosive organic peracid jo skin, mucous membrane, aur aankhon ko burn karta hai.

---

## 10. Clinical Nutrition Safety Thresholds

1. **Hypertension Low-Sodium Rule**:
$$
\text{Sodium Compliance} = 
\begin{cases} 
\text{Compliant (Low Sodium)} & \text{if Sodium} \le 140\text{ mg per serving} \\ 
\text{Contraindicated (Cardiac Warning)} & \text{if Sodium} > 400\text{ mg per serving} 
\end{cases}
$$

2. **Diabetic Maltodextrin Deception**:
$$
\text{Effective Glycemic Index (GI)}: \quad \text{Maltodextrin (110 - 185)} > \text{Pure Glucose (100)} > \text{Sucrose (65)}
$$
Agar label par "No Added Sugar" claim ho aur ingredients me Maltodextrin ho, toh system mathematically isse **Severe Glycemic Risk** mark karta hai.

---

## Summary Sheet: Viva Ready Formula Checklist

| Formula / Logic | Main Variable | Code Location | Key Takeaway for Viva |
| :--- | :--- | :--- | :--- |
| **Potts-Guy Permeability** | $\log K_p$ | `rules_engine.py` | Molecular weight aur lipophilicity se skin absorption rate nikaalna |
| **Fick's Lag Time** | $t_{\text{lag}}$ | `diffusion-kinetics.tsx` | Skin barrier cross karne ka initial delay time ($h^2 / 6D_{sc}$) |
| **Circularity Metric** | $C$ | `image_enhancer.py` | $4\pi \text{Area} / \text{Perimeter}^2 \approx 1.0$ se vegetarian green dot verify karna |
| **Laplacian Sharpness** | $\text{Var}(\nabla^2 I)$ | `image_enhancer.py` | Edge variance se photo blur detect karke sharpen karna |
| **Reference Intake** | $\text{RI}\%$ | `traffic_light_engine.py` | Daily allowance ka percentage calculate karke Green/Amber/Red dena |
| **Descending Hierarchy** | $\sum_{i=1}^3 w_i$ | `label_padhega_engine.py` | Top 3 ingredients pure product ka 70–80% banate hain |
