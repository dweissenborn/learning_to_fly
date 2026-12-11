"""Reading-level check for the story book: every page, in every version a choice can make, inside the book's band.

Usage: pipeline/.venv/Scripts/python modules/story/check.py [-v]
"""
import itertools
import json
import pathlib
import re
import sys

HERE = pathlib.Path(__file__).resolve().parent
sys.path.insert(0, str(HERE.parents[1] / "pipeline"))
from check import check_passages  # noqa: E402

BOOK = json.loads((HERE / "src" / "book.json").read_text(encoding="utf-8"))


def versions(texts):
    """Each way a page can read: (label, sentences) for every mix of the picks it depends on."""
    flat = " ".join(t if isinstance(t, str) else " ".join(v for k, v in t.items() if k != "by") for t in texts)
    keys = sorted({t["by"] for t in texts if isinstance(t, dict)} | ({"koala"} if "{koala}" in flat else set()))
    for combo in itertools.product(*(BOOK["picks"][k] for k in keys)):
        picks = dict(zip(keys, combo))
        yield "/".join(combo), [(t if isinstance(t, str) else t[picks[t["by"]]]).replace("{koala}", picks.get("koala", "")).replace("{guide}", "Rook") for t in texts]


def passage(label, *parts):
    # The cards use quoted dialogue and titles such as "Dr. Bell".
    sentences = re.split(r'(?<!Dr\.)(?<!Mr\.)(?<=[.!?])(?:[”"])?\s+', " ".join(filter(None, parts)))
    return {"id": label, "level": BOOK["level"], "sentences": sentences}


def main():
    passages = [{"id": f"c{c + 1}p{p + 1} {label}".strip(), "level": BOOK["level"], "sentences": sentences}
                for c, ch in enumerate(BOOK["chapters"]) for p, page in enumerate(ch["pages"]) for label, sentences in versions(page["text"])]
    ports = json.loads((HERE / "src" / "letters.json").read_text(encoding="utf-8"))
    for port in ports:
        passages.append(passage(f'{port["id"]}-mail', port["reply"]))
        for index, letter in enumerate(port["letters"]):
            # The opening also changes when the child returns with a previous choice.
            other = port["letters"][1 - index]
            memories = ["", *(branch["memory"] for branch in other["branches"])]
            labels = [branch["label"] + "." for branch in letter["branches"]]
            for visit, memory in enumerate(memories):
                passages.append(passage(f'{letter["id"]}-open-{visit}', port["invite"], memory,
                                        letter["opening"], letter["choice"], *labels))
            for i, branch in enumerate(letter["branches"]):
                passages.append(passage(f'{letter["id"]}-{i + 1}', letter["opening"], letter["choice"],
                                        branch["note"], branch["meaning"], branch["problem"], branch["ending"]))
    adventures = json.loads((HERE / "src" / "adventures.json").read_text(encoding="utf-8"))
    for a in adventures:
        find, make, share = a["find"], a["make"], a["share"]
        passages.append(passage(a["id"] + "-notice", *find["notice"], find["question"], *find["feedback"]))
        for i, choice in enumerate(find["choices"]):
            def named(text):
                return text.replace("{item}", choice["item"])
            label = f'{a["id"]}-{i}'
            passages.append(passage(label + "-find", find["opening"], *find["notice"], find["ask"], choice["result"]))
            for j, plan in enumerate(make["plans"]):
                passages.append(passage(f'{label}-make-{j}', named(make["opening"]), make["ask"], make["instruction"], plan["made"], make["example"]))
            for j, ending in enumerate(share["choices"]):
                passages.append(passage(f'{label}-end-{j}', named(share["opening"]), share["ask"], ending["result"]))
            passages.append(passage(label + "-hall", share["visitors"][i]))
    islands = json.loads((HERE / "src" / "encores.json").read_text(encoding="utf-8"))
    for island in islands:
        passages.append(passage(island["id"] + "-invite", island["invite"], island["opening"], island["clue"]))
        for i, trail in enumerate(island["trails"]):
            for j, ending in enumerate(island["endings"]):
                passages.append(passage(f'{island["id"]}-{i}-{j}', trail["line"], trail["scene"], island["work"], ending, island["replies"][i]))
    docks = json.loads((HERE / "src" / "letterRoutes.json").read_text(encoding="utf-8"))
    for port, dock in docks.items():
        passages.append(passage(port + "-requests", dock["letter"], *(r["request"] for r in dock["routes"]), dock["clue"]))
        for i, route in enumerate(dock["routes"]):
            arrival = docks[route["to"]]
            other = docks[dock["routes"][1 - i]["to"]]
            for n, scene in enumerate(arrival["atLanding"]):
                passages.append(passage(f'{port}-landing-{i}-{n}', route["scene"], scene, other["byPost"]))
    bell = json.loads((HERE / "src" / "bellBoat.json").read_text(encoding="utf-8"))
    passages.append(passage("bell-chart", bell["opening"], bell["chart"]))
    for port, place in bell["ports"].items():
        for sign in bell["signs"]:
            passages.append(passage(port + "-sail-" + sign["name"], place["lookout"], sign["clue"], sign["hint"]))
        for way in ("hand", "post"):
            find = place[way]
            passages.append(passage(port + "-" + way, find["one"], find["more"]))
        passages.append(passage(port + "-joined", place["both"]["scene"]))
        passages.append(passage(port + "-bell", place["shore"], place["found"], place["ring"]))
        passages.append(passage(port + "-tally", place["counting"], "The skipper drew one dot for each stamp.",
                                "Then he drew two more dots for his two oars. All the dots give the dock number."))
        passages.append(passage(port + "-rubbed", place["counting"], "The skipper drew one dot for each stamp.",
                                "Then he rubbed out two dots. The dots left give the dock number."))
    projects = json.loads((HERE / "src" / "bellCargo.json").read_text(encoding="utf-8"))
    for port, project in projects.items():
        passages.append(passage(port + "-cargo-note", project["request"], "Can you send the rest?"))
        for stage in ("start", "part", "made"):
            passages.append(passage(port + "-workshop-" + stage, project[stage], project["result"] if stage == "made" else ""))
    problems, notes, rows = check_passages(passages)
    if "-v" in sys.argv:  # every page's numbers, and the notes on pages easier than the band
        print("\n".join(rows))
        for n in notes:
            print("  note:", n)
    for p in problems:
        print("  FAIL:", p)
    print(f"Story: {len(problems)} page problem(s)." if problems else f"Story OK: all {len(passages)} page versions of the story are inside level {BOOK['level']}.")
    return 1 if problems else 0


if __name__ == "__main__":
    sys.exit(main())
