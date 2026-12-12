import streamlit as st
import numpy as np
import cv2
import matplotlib.pyplot as plt
import sec4
import sec5
import sec6

st.set_page_config(page_title="Multimedia Studio - Sinai University", layout="wide")

st.title("🎛️ Multimedia Systems & Image Processing Studio")
st.caption("Sinai University (Kantara) | Supervised by: Eng. Muhammad Ali Abdul Kareem")

st.sidebar.header("Sections Navigation")
section = st.sidebar.radio(
    "Select Section Module:",
    [
        "Section 04: Digital Images (Gamal)",
        "Section 05: Image Histogram (Ahmed)",
        "Section 06: Color Models CMY/CMYK (Shenouda)",
        "Section 07: Coming Soon (Anas)"
    ]
)

uploaded_file = st.file_uploader("Upload an image to test...", type=["jpg", "jpeg", "png", "bmp"])

if uploaded_file is not None:
    file_bytes = np.asarray(bytearray(uploaded_file.read()), dtype=np.uint8)
    img = cv2.imdecode(file_bytes, cv2.IMREAD_COLOR)

    img_shape, top_left_pixel = sec4.get_image_properties(img)
    c1, c2, c3 = st.columns(3)
    c1.metric("Image Shape (H, W, C)", str(img_shape))
    c2.metric("Top-Left Pixel [B, G, R]", str(top_left_pixel))
    c3.metric("Total Pixels (H * W)", f"{img_shape[0] * img_shape[1]:,}")

    st.divider()

    if section == "Section 04: Digital Images (Gamal)":
        st.subheader("Section 04: Digital Images with OpenCV")
        op = st.selectbox(
            "Choose Operation:",
            ["1. Grayscale Conversion", "2. Binary Thresholding", "3. Resize Image", "4. Rotate Image"]
        )
        col1, col2 = st.columns(2)
        with col1:
            st.markdown("**Original Image (RGB)**")
            st.image(sec4.convert_to_rgb(img), use_container_width=True)
        with col2:
            if op == "1. Grayscale Conversion":
                gray = sec4.convert_to_grayscale(img)
                st.markdown(f"**Grayscale** — Shape: `{gray.shape}`")
                st.image(gray, use_container_width=True)
            elif op == "2. Binary Thresholding":
                t_val = st.slider("Threshold Value (Default=127, Task=100)", 0, 255, 127)
                binary = sec4.apply_binary_threshold(img, t_val)
                st.markdown(f"**Binary Threshold (T={t_val})**")
                st.image(binary, use_container_width=True)
            elif op == "3. Resize Image":
                cw, ch = st.columns(2)
                w = cw.number_input("Width (Default=300, Task=150)", 10, 2000, 300)
                h = ch.number_input("Height (Default=300, Task=150)", 10, 2000, 300)
                resized = sec4.resize_image(img, int(w), int(h))
                st.markdown(f"**Resized** — Shape: `{resized.shape}`")
                st.image(resized, use_container_width=False)
            elif op == "4. Rotate Image":
                ang = st.radio("Angle:", ["90 Clockwise", "180 Degrees", "90 Counter-Clockwise"], horizontal=True)
                rotated = sec4.rotate_image(img, ang)
                st.markdown(f"**Rotated ({ang})** — Shape: `{rotated.shape}`")
                st.image(rotated, use_container_width=True)

    elif section == "Section 05: Image Histogram (Ahmed)":
        st.subheader("Section 05: Image Histogram with Python & OpenCV")
        op = st.selectbox(
            "Choose Histogram Method:",
            [
                "1. plt.hist (Matplotlib)",
                "2. Manual Counting Histogram (Nested Loops)",
                "3. cv2.calcHist (Grayscale)",
                "4. cv2.calcHist (Color BGR)",
                "5. Masked Region Histogram",
                "6. Student Task: 16-Bin Histogram & Pixel Count Verification"
            ]
        )
        col1, col2 = st.columns(2)
        with col1:
            st.markdown("**Grayscale Reference**")
            st.image(sec4.convert_to_grayscale(img), use_container_width=True)
        with col2:
            if op == "1. plt.hist (Matplotlib)":
                fig = sec5.plot_plt_hist(img)
                st.pyplot(fig)
                plt.close(fig)
            elif op == "2. Manual Counting Histogram (Nested Loops)":
                fig = sec5.plot_manual_histogram(img)
                st.pyplot(fig)
                plt.close(fig)
            elif op == "3. cv2.calcHist (Grayscale)":
                fig, h_shape, zero_count = sec5.plot_calchist_gray(img)
                st.pyplot(fig)
                plt.close(fig)
                st.info(f"hist.shape: `{h_shape}` | Pixels with value 0: `{zero_count}`")
            elif op == "4. cv2.calcHist (Color BGR)":
                fig = sec5.plot_calchist_color(img)
                st.pyplot(fig)
                plt.close(fig)
            elif op == "5. Masked Region Histogram":
                m_type = st.radio("Mask Type:", ["Square [50:150, 50:150]", "Top Half Mask"], horizontal=True)
                fig, mask, masked_sum = sec5.plot_masked_histogram(img, m_type)
                st.pyplot(fig)
                plt.close(fig)
                st.info(f"Masked Pixels Sum: `{masked_sum:,}`")
                st.image(mask, caption="Applied Binary Mask", width=200)
            elif op == "6. Student Task: 16-Bin Histogram & Pixel Count Verification":
                fig, h16_shape, total_hist, total_px = sec5.plot_16bin_task(img)
                st.pyplot(fig)
                plt.close(fig)
                st.success(f"16-bin shape: `{h16_shape}` | hist.sum() = `{total_hist:,}` == H*W = `{total_px:,}`")

    elif section == "Section 06: Color Models CMY/CMYK (Shenouda)":
        st.subheader("Section 06: Color Models — CMY & CMYK")
        op = st.selectbox(
            "Choose Color Model Operation:",
            [
                "1. CMY Color Model (Subtractive Negative)",
                "2. CMYK Color Model (4 Ink Separations + RGB Reconstruction)",
                "3. Student Task: Single-Pixel RGB to CMYK Converter"
            ]
        )
        if op == "1. CMY Color Model (Subtractive Negative)":
            col1, col2 = st.columns(2)
            with col1:
                st.markdown("**Original Image (RGB)**")
                st.image(sec4.convert_to_rgb(img), use_container_width=True)
            with col2:
                st.markdown("**CMY Image (Negative of RGB)**")
                st.image(sec6.convert_to_cmy(img), use_container_width=True)

        elif op == "2. CMYK Color Model (4 Ink Separations + RGB Reconstruction)":
            fig, reconstructed_rgb = sec6.convert_to_cmyk(img)
            st.markdown("**CMYK Individual Ink Separations (Darker = More Ink)**")
            st.pyplot(fig)
            plt.close(fig)
            col1, col2 = st.columns(2)
            with col1:
                st.markdown("**Original Image (RGB)**")
                st.image(sec4.convert_to_rgb(img), use_container_width=True)
            with col2:
                st.markdown("**Reconstructed RGB from CMYK**")
                st.image(reconstructed_rgb, use_container_width=True)

        elif op == "3. Student Task: Single-Pixel RGB to CMYK Converter":
            cr, cg, cb = st.columns(3)
            r_in = cr.slider("R (0-255)", 0, 255, 255)
            g_in = cg.slider("G (0-255)", 0, 255, 0)
            b_in = cb.slider("B (0-255)", 0, 255, 0)
            c_out, m_out, y_out, k_out = sec6.rgb_to_cmyk(r_in, g_in, b_in)
            st.success(f"RGB({r_in}, {g_in}, {b_in}) ➔ CMYK({c_out:.2f}, {m_out:.2f}, {y_out:.2f}, {k_out:.2f})")

    else:
        st.info("قسم السكشن السابع (أنس) جاهز للدمج فور نزول ملف السكشن من م. محمد علي.")
else:
    st.warning("من فضلك ارفع صورة من الأعلى لتشغيل وظائف المشروع.")
