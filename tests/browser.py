from pathlib import Path
import argparse
import json
from playwright.sync_api import sync_playwright

parser = argparse.ArgumentParser()
parser.add_argument("path", type=Path, nargs="?", default=Path("dist/PlaidSpare.html"))
parser.add_argument("--channel")
parser.add_argument("--screens", type=Path)
args = parser.parse_args()
with sync_playwright() as pw:
    browser = pw.chromium.launch(channel=args.channel)
    page = browser.new_page(offline=True, viewport={"width": 1400, "height": 950})
    page.set_default_timeout(7000)
    errors = []
    page.on("pageerror", lambda e: errors.append(str(e)))
    page.on("request", lambda req: errors.append(req.url) if req.url.startswith("http") else None)
    page.goto(args.path.resolve().as_uri())
    loc = page.locator
    for width in (1400, 1024, 820, 320, 390):
        page.set_viewport_size({"width":width, "height":844})
        assert page.evaluate("document.documentElement.scrollWidth <= innerWidth"), width
        if args.screens and width in (1400,390):
            args.screens.mkdir(exist_ok=True, parents=True)
            img = "preview.png" if width == 1400 else "mobile.png"
            page.screenshot(path=args.screens / img, full_page=True)
    import xml.etree.ElementTree as ET
    assert loc("#length").text_content()=="29"
    loc("#compact").click()
    assert loc("#length").text_content()=="16"
    loc("#tryBad").click()
    assert loc("#svg").is_disabled()
    loc("#reserve").click()
    loc("#pin").click()
    assert loc("#compact").is_disabled() and loc("#paint").is_disabled() and loc("#k").is_disabled()
    loc("#tryBad").click()
    assert "取 C" in loc("#labTitle").inner_text()
    with page.expect_download() as dl:
        loc("#svg").click()
    root=ET.parse(dl.value.path()).getroot()
    assert root.attrib["width"]=="560mm" and root.attrib["height"]=="440mm"
    labels=[t.text for t in root.findall("{*}text")]
    assert labels==["A CUT","B SKIP","C CUT"], labels
    with page.expect_download() as dl:
        loc("#save").click()
    original=dl.value.path().read_bytes()
    assert json.loads(original)["locked"]
    loc("#pin").click()
    loc("#example").select_option("2")
    assert "0 格" in loc("#message").inner_text()
    loc("#undo").click()
    assert loc("#example").input_value()=="0"
    loc("#paint").click()
    loc("#fabric").scroll_into_view_if_needed()
    pos=loc("#fabric").bounding_box()
    x=pos["x"]+pos["width"]/2
    y=pos["y"]+pos["height"]/2
    page.mouse.move(x,y)
    page.mouse.down()
    page.mouse.move(x+40,y+18,steps=8)
    page.mouse.up()
    assert page.evaluate("model.bad.length")>50
    loc("#undo").click()
    assert page.evaluate("model.bad.length")==50
    loc("#w").fill("57")
    loc("#params button").click()
    assert loc("#error").text_content()
    loc("#w").fill("56")
    loc("#params button").click()
    assert loc("#length").text_content()=="—"
    assert loc("#pin").is_disabled()
    loc("#upload").set_input_files({"name":"data.json","mimeType":"application/json","buffer":original})
    loc("#pin[aria-pressed=true]").wait_for()
    assert "取 C" in loc("#labTitle").inner_text()
    loc("#pin").click()
    loc("#upload").set_input_files({"name":"bad.json","mimeType":"application/json","buffer":b'{"version": 123}'})
    page.wait_for_function('document.getElementById("error").textContent.length>0')
    assert loc("#length").text_content()=="29"
    assert not errors, errors
    browser.close()
    print("PASS offline desktop, mobile, interactions and exports")
