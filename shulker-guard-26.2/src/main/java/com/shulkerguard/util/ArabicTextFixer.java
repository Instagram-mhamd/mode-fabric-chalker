package com.shulkerguard.util;

import com.shulkerguard.config.ShulkerGuardConfig;
import net.minecraft.locale.Language;
import net.minecraft.network.chat.Component;
import net.minecraft.network.chat.MutableComponent;

import java.util.ArrayList;
import java.util.HashMap;
import java.util.List;
import java.util.Map;

/**
 * Zero-dependency pure-Java Arabic letter shaper and RTL BiDi reorderer for Minecraft 26.2.
 * Fixes disconnected and reversed Arabic text in tooltips, held-shulker HUD, and server game messages
 * when Minecraft's active language is LTR (e.g. English) and skips already-shaped text to avoid
 * double-reversing.
 */
public final class ArabicTextFixer {
    // Each entry: { isolated, final, initial, medial } in Unicode Arabic Presentation Forms-B
    private static final Map<Character, char[]> FORMS = new HashMap<>();

    static {
        FORMS.put('\u0621', new char[]{'\uFE80', '\uFE80', '\uFE80', '\uFE80'}); // ء
        FORMS.put('\u0622', new char[]{'\uFE81', '\uFE82', '\uFE81', '\uFE82'}); // آ
        FORMS.put('\u0623', new char[]{'\uFE83', '\uFE84', '\uFE83', '\uFE84'}); // أ
        FORMS.put('\u0624', new char[]{'\uFE85', '\uFE86', '\uFE85', '\uFE86'}); // ؤ
        FORMS.put('\u0625', new char[]{'\uFE87', '\uFE88', '\uFE87', '\uFE88'}); // إ
        FORMS.put('\u0626', new char[]{'\uFE89', '\uFE8A', '\uFE8B', '\uFE8C'}); // ئ
        FORMS.put('\u0627', new char[]{'\uFE8D', '\uFE8E', '\uFE8D', '\uFE8E'}); // ا
        FORMS.put('\u0628', new char[]{'\uFE8F', '\uFE90', '\uFE91', '\uFE92'}); // ب
        FORMS.put('\u0629', new char[]{'\uFE93', '\uFE94', '\uFE93', '\uFE94'}); // ة
        FORMS.put('\u062A', new char[]{'\uFE95', '\uFE96', '\uFE97', '\uFE98'}); // ت
        FORMS.put('\u062B', new char[]{'\uFE99', '\uFE9A', '\uFE9B', '\uFE9C'}); // ث
        FORMS.put('\u062C', new char[]{'\uFE9D', '\uFE9E', '\uFE9F', '\uFEA0'}); // ج
        FORMS.put('\u062D', new char[]{'\uFEA1', '\uFEA2', '\uFEA3', '\uFEA4'}); // ح
        FORMS.put('\u062E', new char[]{'\uFEA5', '\uFEA6', '\uFEA7', '\uFEA8'}); // خ
        FORMS.put('\u062F', new char[]{'\uFEA9', '\uFEAA', '\uFEA9', '\uFEAA'}); // د
        FORMS.put('\u0630', new char[]{'\uFEAB', '\uFEAC', '\uFEAB', '\uFEAC'}); // ذ
        FORMS.put('\u0631', new char[]{'\uFEAD', '\uFEAE', '\uFEAD', '\uFEAE'}); // ر
        FORMS.put('\u0632', new char[]{'\uFEAF', '\uFEB0', '\uFEAF', '\uFEB0'}); // ز
        FORMS.put('\u0633', new char[]{'\uFEB1', '\uFEB2', '\uFEB3', '\uFEB4'}); // س
        FORMS.put('\u0634', new char[]{'\uFEB5', '\uFEB6', '\uFEB7', '\uFEB8'}); // ش
        FORMS.put('\u0635', new char[]{'\uFEB9', '\uFEBA', '\uFEBB', '\uFEBC'}); // ص
        FORMS.put('\u0636', new char[]{'\uFEBD', '\uFEBE', '\uFEBF', '\uFEC0'}); // ض
        FORMS.put('\u0637', new char[]{'\uFEC1', '\uFEC2', '\uFEC3', '\uFEC4'}); // ط
        FORMS.put('\u0638', new char[]{'\uFEC5', '\uFEC6', '\uFEC7', '\uFEC8'}); // ظ
        FORMS.put('\u0639', new char[]{'\uFEC9', '\uFECA', '\uFECB', '\uFECC'}); // ع
        FORMS.put('\u063A', new char[]{'\uFECD', '\uFECE', '\uFECF', '\uFED0'}); // غ
        FORMS.put('\u0641', new char[]{'\uFED1', '\uFED2', '\uFED3', '\uFED4'}); // ف
        FORMS.put('\u0642', new char[]{'\uFED5', '\uFED6', '\uFED7', '\uFED8'}); // ق
        FORMS.put('\u0643', new char[]{'\uFED9', '\uFEDA', '\uFEDB', '\uFEDC'}); // ك
        FORMS.put('\u0644', new char[]{'\uFEDD', '\uFEDE', '\uFEDF', '\uFEE0'}); // ل
        FORMS.put('\u0645', new char[]{'\uFEE1', '\uFEE2', '\uFEE3', '\uFEE4'}); // م
        FORMS.put('\u0646', new char[]{'\uFEE5', '\uFEE6', '\uFEE7', '\uFEE8'}); // ن
        FORMS.put('\u0647', new char[]{'\uFEE9', '\uFEEA', '\uFEEB', '\uFEEC'}); // ه
        FORMS.put('\u0648', new char[]{'\uFEED', '\uFEEE', '\uFEED', '\uFEEE'}); // و
        FORMS.put('\u0649', new char[]{'\uFEEF', '\uFEF0', '\uFEEF', '\uFEF0'}); // ى
        FORMS.put('\u064A', new char[]{'\uFEF1', '\uFEF2', '\uFEF3', '\uFEF4'}); // ي
        // Extended Persian/Kurdish letters often used in Arabic servers
        FORMS.put('\u067E', new char[]{'\uFB56', '\uFB57', '\uFB58', '\uFB59'}); // پ
        FORMS.put('\u0686', new char[]{'\uFB7A', '\uFB7B', '\uFB7C', '\uFB7D'}); // چ
        FORMS.put('\u0698', new char[]{'\uFB8A', '\uFB8B', '\uFB8A', '\uFB8B'}); // ژ
        FORMS.put('\u06AF', new char[]{'\uFB92', '\uFB93', '\uFB94', '\uFB95'}); // گ
    }

    private ArabicTextFixer() {
    }

    public static boolean shouldFixForCurrentClient() {
        if (!ShulkerGuardConfig.get().enableArabicTextFix) {
            return false;
        }
        return !Language.getInstance().isDefaultRightToLeft();
    }

    public static String fixIfNeeded(String input) {
        if (input == null || input.isEmpty() || !shouldFixForCurrentClient()) {
            return input == null ? "" : input;
        }
        return fix(input);
    }

    public static Component fixComponentIfNeeded(Component component) {
        if (component == null || !shouldFixForCurrentClient()) {
            return component;
        }
        String raw = component.getString();
        if (!containsArabic(raw) || containsPresentationForms(raw)) {
            return component;
        }
        if (component.getSiblings().isEmpty()) {
            return Component.literal(fix(raw)).setStyle(component.getStyle());
        }
        if (component.getContents() instanceof net.minecraft.network.chat.contents.PlainTextContents ptc) {
            MutableComponent rebuilt = Component.literal(fix(ptc.text())).setStyle(component.getStyle());
            for (Component sibling : component.getSiblings()) {
                rebuilt.append(fixComponentIfNeeded(sibling));
            }
            return rebuilt;
        }
        return Component.literal(fix(raw)).setStyle(component.getStyle());
    }

    /**
     * Shapes Arabic letters into connected Presentation Forms-B (including Lam-Alef ligatures)
     * and reorders mixed RTL/LTR runs so Arabic displays right-to-left while keeping English and
     * numbers left-to-right.
     */
    public static String fix(String input) {
        if (input == null || input.isEmpty()) {
            return "";
        }
        if (!containsArabic(input) || containsPresentationForms(input)) {
            return input;
        }

        String shaped = shapeArabic(input);
        return reorderRtlRuns(shaped);
    }

    private static String shapeArabic(String text) {
        int len = text.length();
        StringBuilder out = new StringBuilder(len);

        for (int i = 0; i < len; i++) {
            char c = text.charAt(i);

            if (isTashkeel(c)) {
                out.append(c);
                continue;
            }

            if (!FORMS.containsKey(c)) {
                out.append(c);
                continue;
            }

            char prev = findPrevBaseChar(text, i);
            char next = findNextBaseChar(text, i);
            boolean connectPrev = canJoinNext(prev) && canJoinPrev(c);

            // Lam-Alef ligatures
            if (c == '\u0644' && isAlefVariant(next)) {
                int nextIdx = findNextBaseIndex(text, i);
                out.append(getLamAlefLigature(next, connectPrev));
                i = nextIdx;
                continue;
            }

            boolean connectNext = canJoinNext(c) && canJoinPrev(next);
            char[] forms = FORMS.get(c);
            if (connectPrev && connectNext) {
                out.append(forms[3]); // medial
            } else if (connectPrev) {
                out.append(forms[1]); // final
            } else if (connectNext) {
                out.append(forms[2]); // initial
            } else {
                out.append(forms[0]); // isolated
            }
        }
        return out.toString();
    }

    private static String reorderRtlRuns(String shaped) {
        List<String> tokens = new ArrayList<>();
        int i = 0;
        int len = shaped.length();

        while (i < len) {
            char c = shaped.charAt(i);
            if (isLtrChar(c)) {
                int start = i;
                while (i < len) {
                    char cur = shaped.charAt(i);
                    if (isLtrChar(cur) || isInlineLtrPunct(cur, shaped, i)) {
                        i++;
                    } else if (cur == ' ' && hasFollowingLtr(shaped, i + 1)) {
                        i++;
                    } else {
                        break;
                    }
                }
                tokens.add(shaped.substring(start, i));
            } else {
                tokens.add(String.valueOf(mirrorBracket(c)));
                i++;
            }
        }

        StringBuilder result = new StringBuilder(len);
        for (int t = tokens.size() - 1; t >= 0; t--) {
            result.append(tokens.get(t));
        }
        return result.toString();
    }

    private static boolean hasFollowingLtr(String s, int idx) {
        return idx < s.length() && isLtrChar(s.charAt(idx));
    }

    private static boolean isLtrChar(char c) {
        return (c >= 'A' && c <= 'Z')
                || (c >= 'a' && c <= 'z')
                || (c >= '0' && c <= '9');
    }

    private static boolean isInlineLtrPunct(char c, String s, int idx) {
        if (c != '.' && c != ',' && c != ':' && c != '/' && c != '+' && c != '-' && c != '_' && c != '%') {
            return false;
        }
        if (c == '%') {
            return idx > 0 && isLtrChar(s.charAt(idx - 1));
        }
        return idx + 1 < s.length() && isLtrChar(s.charAt(idx + 1));
    }

    private static char mirrorBracket(char c) {
        return switch (c) {
            case '(' -> ')';
            case ')' -> '(';
            case '[' -> ']';
            case ']' -> '[';
            case '{' -> '}';
            case '}' -> '{';
            case '<' -> '>';
            case '>' -> '<';
            default -> c;
        };
    }

    private static boolean containsArabic(String s) {
        for (int i = 0; i < s.length(); i++) {
            char c = s.charAt(i);
            if ((c >= '\u0600' && c <= '\u06FF') || (c >= '\u0750' && c <= '\u077F')) {
                return true;
            }
        }
        return false;
    }

    private static boolean containsPresentationForms(String s) {
        for (int i = 0; i < s.length(); i++) {
            char c = s.charAt(i);
            if ((c >= '\uFE70' && c <= '\uFEFC') || (c >= '\uFB50' && c <= '\uFDFF')) {
                return true;
            }
        }
        return false;
    }

    private static boolean isTashkeel(char c) {
        return (c >= '\u064B' && c <= '\u065F') || c == '\u0670';
    }

    private static char findPrevBaseChar(String s, int idx) {
        for (int i = idx - 1; i >= 0; i--) {
            char c = s.charAt(i);
            if (!isTashkeel(c)) {
                return c;
            }
        }
        return 0;
    }

    private static int findNextBaseIndex(String s, int idx) {
        for (int i = idx + 1; i < s.length(); i++) {
            char c = s.charAt(i);
            if (!isTashkeel(c)) {
                return i;
            }
        }
        return -1;
    }

    private static char findNextBaseChar(String s, int idx) {
        int nextIdx = findNextBaseIndex(s, idx);
        return nextIdx == -1 ? 0 : s.charAt(nextIdx);
    }

    private static boolean canJoinPrev(char c) {
        return FORMS.containsKey(c) && c != '\u0621';
    }

    private static boolean canJoinNext(char c) {
        if (!FORMS.containsKey(c)) {
            return false;
        }
        return switch (c) {
            case '\u0621', '\u0622', '\u0623', '\u0624', '\u0625', '\u0627',
                 '\u0629', '\u062F', '\u0630', '\u0631', '\u0632', '\u0648',
                 '\u0649', '\u0698' -> false;
            default -> true;
        };
    }

    private static boolean isAlefVariant(char c) {
        return c == '\u0622' || c == '\u0623' || c == '\u0625' || c == '\u0627';
    }

    private static char getLamAlefLigature(char alef, boolean connectPrev) {
        return switch (alef) {
            case '\u0622' -> connectPrev ? '\uFEF6' : '\uFEF5'; // لآ
            case '\u0623' -> connectPrev ? '\uFEF8' : '\uFEF7'; // لأ
            case '\u0625' -> connectPrev ? '\uFEFA' : '\uFEF9'; // لإ
            default -> connectPrev ? '\uFEFC' : '\uFEFB';       // لا
        };
    }
}
