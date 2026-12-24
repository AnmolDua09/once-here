# Face matching test (Phase 5)

Measures whether face matching is accurate enough to use in once here. It runs only on this
Mac and isn't connected to the website. It suggests names; it never tags anyone.

**Only use photos of people who have said yes to this test.** `data/`, `results/` and `models/`
are ignored by Git. Delete `data/` and `results/` when you're done, or a person's photos if they
change their mind.

## Setup (once)

```bash
cd ~/once-here/face-worker
python3.12 -m venv .venv
.venv/bin/pip install -r requirements.txt
.venv/bin/python download_models.py
```

## Run the test

1. **Reference photos:** `data/people/<name>/`, about 3 per person, with only that person in the
   photo. Different days and lighting are better than three from the same minute.
2. **Test photos:** 30 to 50 in `data/photos/`. Don't reuse reference photos. Include some with
   people who have no folder, and some with none of your people, to see if strangers get matched.
3. Make the answer sheet: `.venv/bin/python evaluate.py --label`
4. Open `data/truth.csv` and fill in `people`: `asha;ben`, or `none`. Blank rows are skipped.
5. Run it: `.venv/bin/python evaluate.py`

## Reading the result

- **Precision:** of the names suggested, how many were right. Low means people are shown wrong names.
- **Recall:** of the people really in the photos, how many were found. Low means missed people.
- **Threshold:** how similar two faces must be. Higher means fewer wrong names, but more misses.
  The score is a similarity, not a probability.
- The threshold is chosen on half of the photos and checked on the other half. Trust the second number.
- `results/mistakes.csv` lists every wrong or missed person.

## How it works

1. YuNet finds faces, in a small and a large copy of each photo.
2. SFace turns each face into 128 numbers (an embedding). Nothing is trained.
3. Each person's reference embeddings are averaged, and faces are compared by cosine similarity.
4. Each face gets at most one name, and each name is used once per photo.

Embeddings stay in memory and are gone when the script ends.

Tests: `.venv/bin/python -m unittest discover -s tests`

Models: [YuNet and SFace from OpenCV Zoo](https://github.com/opencv/opencv_zoo) (SFace is Apache 2.0).
