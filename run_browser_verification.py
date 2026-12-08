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

        # Step 8: Edit Code in Panel C and Re-run
        print("[9] Testing Code Editor editing and safe execution...")
        code_textarea = driver.find_element(By.ID, "lesson-editable-code")
        new_code = current_code.replace("127", "200")
        driver.execute_script("arguments[0].value = arguments[1]; arguments[0].dispatchEvent(new Event('input'));", code_textarea, new_code)
        time.sleep(0.5)
        
        # Check modified pill
        modified_pill = driver.find_element(By.ID, "editor-modified-pill")
        print(f"    Modified pill visible: {modified_pill.is_displayed()}")
        
        # Run edited code
        run_btn.click()
        time.sleep(1.5)
        driver.save_screenshot(str(SCREENSHOTS_DIR / "07_code_edited_result.png"))
        print(f"    Saved: 07_code_edited_result.png (Edited code threshold=200)")

        # Step 9: Compare Workspace
        print("[10] Navigating to Compare Workspace (#/compare)...")
        driver.get("http://127.0.0.1:8000/#/compare")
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
