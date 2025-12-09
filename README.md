# Dual N-Back (Open Source)

An open-source, cross-platform Dual N-Back game for working-memory training.
Play in your browser or download a desktop build, track your progress, and contribute improvements.

---

## What is Dual N-Back?

Dual N-Back is a cognitive training task designed to challenge **working memory**—the brain’s ability to hold and update information over short periods.

In a standard Dual N-Back session:

- You see a visual stimulus (usually a square appearing in a grid position).
- You hear an auditory stimulus (usually a spoken letter or sound).
- Your job is to indicate whether the current visual position matches the one **N steps back**, and separately whether the current sound matches the one **N steps back**.
- “N” adapts up or down based on your performance, keeping the task near your cognitive limit.

Because you have to track **two streams at once**, Dual N-Back places heavy load on updating, attention control, and interference resistance—core components of working memory.

---

## Why train Dual N-Back?

### 1) Working memory is a bottleneck skill
Working memory supports everyday thinking: mental math, reading comprehension, following multi-step instructions, reasoning through new problems, and staying focused under distraction.

### 2) Evidence shows reliable “near-transfer”
Across many studies, Dual (and single) N-Back training **consistently improves performance on the trained task and closely related working-memory tasks**. Meta-analyses find medium-sized improvements on similar WM measures after training.

### 3) “Far-transfer” is possible but debated
Some influential studies reported improvements in **fluid intelligence** (novel problem-solving ability). Later work and meta-analyses show mixed results: some find small transfer effects; others find little to none.

**Takeaway:** Dual N-Back is not magic IQ fuel, but it *is* a well-studied way to train working memory and attentional control. If far-transfer happens for you, think of it as a bonus—not a guarantee.

---

## How to play

1. Start a session at a low N (e.g., 1-back or 2-back).
2. For each trial:
   - Press the **Visual** key/button if the *position* matches N steps back.
   - Press the **Audio** key/button if the *sound* matches N steps back.
   - Press both if both match.
   - If nothing matches, do nothing.
3. Try to keep accuracy around **60–80%**.
   The game will auto-adjust N to stay challenging.

Most players train **15–25 minutes per day**, 3–5 days per week.

---

## Features (current / planned)

- Adaptive Dual N-Back (visual + audio streams)
- Configurable grid size, speed, match rate
- Session stats (accuracy, hits/false alarms, N history)

## Research links (accessible sources)

There is a lot of research available on the benefits to N-Back and Dual N-Back practice available in the literature.

### Key Dual N-Back studies

- **Jaeggi et al., 2008**. *Improving fluid intelligence with training on working memory.* Original Dual N-Back paper reporting far-transfer to Gf.  [JSTOR](https://www.jstor.org/stable/pdf/25461885.pdf)

- **Salminen et al., 2016.** *Transfer after Dual n-Back Training Depends on Striatal Activation.*  Well-cited neurocognitive study on mechanisms and transfer moderators. [Journal of Neuroscience](https://www.jneurosci.org/content/36/39/10198)


### Meta-analyses / reviews

- **Au et al., 2014.*** Improving fluid intelligence with training on working memory: a meta-analysis.*  Focused n-back meta-analysis; finds small but nonzero Gf transfer on average.
[SpringerLink](https://link.springer.com/content/pdf/10.3758/s13423-014-0699-x.pdf)

- **Melby-Lervåg & Hulme, 2013.** *Is working memory training effective? A meta-analytic review.* Cautious review: robust near-transfer, limited far-transfer. [APA](https://www.apa.org/pubs/journals/releases/dev-49-2-270.pdf)

- **von Bastian & Oberauer, 2017** *Working memory training revisited: multi-level meta-analysis of n-back transfer.*  Large-scale analysis emphasizing task-specificity of transfer. Open materials. [SpringerLink](https://link.springer.com/content/pdf/10.3758/s13423-016-1217-0.pdf)

- **Frontiers in Human Neuroscience, 2025.** *Exploring the n-back task: insights, applications, and practical use.*  Very accessible, modern open-access overview of task variants and evidence. [Frontiers](https://www.frontiersin.org/journals/human-neuroscience/articles/10.3389/fnhum.2025.1721330/full)