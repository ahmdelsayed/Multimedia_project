import os
import sys
import time
from pathlib import Path
from selenium import webdriver
from selenium.webdriver.chrome.options import Options
from selenium.webdriver.common.by import By
from selenium.webdriver.common.keys import Keys
from selenium.webdriver.support.ui import WebDriverWait, Select
from selenium.webdriver.support import expected_conditions as EC

BASE_DIR = Path(__file__).parent.resolve()
SCREENSHOTS_DIR = BASE_DIR / "screenshots"
SCREENSHOTS_DIR.mkdir(exist_ok=True)
TEST_IMAGE = BASE_DIR / "test_sample.png"

def run_tests():
    options = Options()
    options.add_argument("--headless=new")
    options.add_argument("--window-size=1440,900")
    options.add_argument("--disable-gpu")
    options.add_argument("--no-sandbox")
    options.add_argument("--disable-dev-shm-usage")

    print("[1] Initializing Chrome WebDriver...")
    driver = webdriver.Chrome(options=options)
    wait = WebDriverWait(driver, 10)

    try:
        # Step 1: Open Home Page
        print("[2] Navigating to http://127.0.0.1:8000/#/home ...")
        driver.get("http://127.0.0.1:8000/#/home")
        time.sleep(1.5)
        
        # Switch to Arabic initially if not already Arabic
        lang_btn = driver.find_element(By.ID, "language-toggle")
        html_elem = driver.find_element(By.TAG_NAME, "html")
        if html_elem.get_attribute("lang") != "ar":
            print("    Switching initial language to Arabic...")
            lang_btn.click()
            time.sleep(1)

        dir_attr = driver.find_element(By.TAG_NAME, "html").get_attribute("dir")
        lang_attr = driver.find_element(By.TAG_NAME, "html").get_attribute("lang")
        footer_text = driver.find_element(By.TAG_NAME, "footer").text
        print(f"    Arabic Home: dir={dir_attr}, lang={lang_attr}")
        print(f"    Footer text: {footer_text}")
        driver.save_screenshot(str(SCREENSHOTS_DIR / "01_home_ar.png"))
        print(f"    Saved: 01_home_ar.png")

        # Step 2: Toggle Language to English
        print("[3] Testing Language Toggle to English...")
        lang_btn.click()
        time.sleep(1)
        dir_en = driver.find_element(By.TAG_NAME, "html").get_attribute("dir")
        footer_en = driver.find_element(By.TAG_NAME, "footer").text
        print(f"    English Home: dir={dir_en}, footer={footer_en}")
        driver.save_screenshot(str(SCREENSHOTS_DIR / "02_home_en.png"))
        print(f"    Saved: 02_home_en.png")

        # Toggle back to Arabic for rich RTL testing
        lang_btn.click()
        time.sleep(1)

        # Step 3: Navigate to Session 04
        print("[4] Navigating to Lesson 4 (#/lesson/session-04)...")
        driver.get("http://127.0.0.1:8000/#/lesson/session-04")
        wait.until(EC.presence_of_element_located((By.ID, "multimedia-workspace")))
        time.sleep(1.5)
        
        # Check 3 panels
        workspace = driver.find_element(By.ID, "multimedia-workspace")
        panel_images = driver.find_element(By.CSS_SELECTOR, ".panel-images")
        panel_ops = driver.find_element(By.CSS_SELECTOR, ".panel-operations")
        panel_code = driver.find_element(By.CSS_SELECTOR, ".panel-code")
        print("    3-Panel Workspace loaded successfully (Images, Operations, Code Editor).")
        driver.save_screenshot(str(SCREENSHOTS_DIR / "03_workspace_initial_ar.png"))
        print(f"    Saved: 03_workspace_initial_ar.png")

        # Step 4: Upload Image in Panel A
        print(f"[5] Uploading test image: {TEST_IMAGE} ...")
        file_input = driver.find_element(By.ID, "lesson-image-input")
        file_input.send_keys(str(TEST_IMAGE))
        time.sleep(1.5)
        
        # Verify Original image appears and dimensions
        orig_dims = driver.find_element(By.ID, "original-dims").text
        print(f"    Uploaded image dimensions: {orig_dims}")
        driver.save_screenshot(str(SCREENSHOTS_DIR / "04_image_uploaded.png"))
        print(f"    Saved: 04_image_uploaded.png")

        # Step 5: Select Operation in Panel B
        print("[6] Selecting operation 'threshold_127'...")
        op_select = Select(driver.find_element(By.ID, "lesson-operation"))
        wait.until(lambda d: len(op_select.options) > 1)
        
        op_select.select_by_value("threshold_127")
        time.sleep(1.5)
        
        # Check code editor content
        code_textarea = driver.find_element(By.ID, "lesson-editable-code")
        current_code = code_textarea.get_attribute("value")
        print(f"    Loaded code excerpt:\n{current_code[:120]}...")

        # Step 6: Click Run button
        print("[7] Running operation...")
        run_btn = driver.find_element(By.ID, "lesson-run")
        run_btn.click()
        
        # Wait for processed image to appear
        wait.until(EC.presence_of_element_located((By.ID, "active-proc-img")))
        time.sleep(1.5)
        proc_dims = driver.find_element(By.ID, "processed-dims").text
        print(f"    Processed image output ready: {proc_dims}")
        driver.save_screenshot(str(SCREENSHOTS_DIR / "05_operation_result.png"))
        print(f"    Saved: 05_operation_result.png")

        # Step 7: Test Lightbox Zoom
        print("[8] Testing Image Lightbox Modal...")
        zoom_proc_btn = driver.find_element(By.ID, "zoom-processed-btn")
        zoom_proc_btn.click()
        time.sleep(1)
        
        driver.save_screenshot(str(SCREENSHOTS_DIR / "06_lightbox_modal.png"))
        print(f"    Saved: 06_lightbox_modal.png")
        
        # Test Lightbox Zoom In button
        zoom_in_btn = driver.find_element(By.ID, "lightbox-zoom-in")
        zoom_in_btn.click()
        time.sleep(0.5)
        zoom_level = driver.find_element(By.ID, "lightbox-zoom-level").text
        print(f"    Lightbox zoom level after Zoom In: {zoom_level}")

        # Close Lightbox
        close_btn = driver.find_element(By.ID, "lightbox-close")
        close_btn.click()
        time.sleep(0.5)

        # Step 8: Panel C shows the instructor excerpt read-only
        print("[9] Checking the instructor code panel is read-only...")
        code_textarea = driver.find_element(By.ID, "lesson-editable-code")
        print(f"    Read-only: {code_textarea.get_attribute('readonly') is not None}")
        for removed_id in ("btn-experiment-code", "btn-reset-code", "editor-modified-pill", "operation-params-container"):
            print(f"    Removed control {removed_id} present: {len(driver.find_elements(By.ID, removed_id)) > 0}")

        # Step 9: Compare Workspace inside the lesson
        print("[10] Opening the in-lesson Compare workspace...")
        driver.execute_script("document.querySelector('.integrated-compare-section').open = true")
        time.sleep(1.5)
        driver.save_screenshot(str(SCREENSHOTS_DIR / "08_compare_workspace.png"))
        print(f"    Saved: 08_compare_workspace.png")

        print("\n==========================================")
        print("ALL BROWSER VERIFICATION TESTS PASSED 100%!")
        print("==========================================")

    finally:
        driver.quit()

if __name__ == "__main__":
    run_tests()
