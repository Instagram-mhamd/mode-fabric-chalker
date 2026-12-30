package com.shulkerguard.market;

import net.minecraft.core.component.DataComponents;
import net.minecraft.network.chat.Component;
import net.minecraft.world.item.ItemStack;
import net.minecraft.world.item.component.ItemLore;

import java.util.List;
import java.util.Locale;
import java.util.Optional;
import java.util.OptionalDouble;
import java.util.regex.Matcher;
import java.util.regex.Pattern;

public final class AuctionLoreParser {
    private static final List<String> AUCTION_TITLE_KEYWORDS = List.of(
            "auction", "ah", "market", "bidding", "bin",
            "مزاد", "المزاد", "سوق", "السوق", "عروض"
    );

    private static final List<String> SHOP_TITLE_KEYWORDS = List.of(
            "shop", "store", "merchant", "blocks", "ores", "farming", "food", "mob drops",
            "شوب", "الشوب", "متجر", "المتجر", "محل", "شراء", "بيع"
    );

    private static final Pattern COLOR_CODE_PATTERN = Pattern.compile("§[0-9a-fk-orx]", Pattern.CASE_INSENSITIVE);

    private static final Pattern LABELED_PRICE_PATTERN = Pattern.compile(
            "(?:price|cost|buy\\s*(?:it\\s*)?now|bin|bid|starting\\s*bid|total|السعر|سعر|التكلفة|مزايدة)\\s*[:：\\-]?\\s*(?:\\$|€|£|usd)?\\s*([0-9][0-9.,\\s]*)\\s*([kmbKMB])?",
            Pattern.CASE_INSENSITIVE | Pattern.UNICODE_CASE
    );

    private static final Pattern SHOP_BUY_PATTERN = Pattern.compile(
            "(?:buy\\s*price|buy\\s*for|left[\\s\\-]*click.*?buy|buy|سعر\\s*الشراء|للشراء|شراء)\\s*[:：\\-]?\\s*(?:\\$|€|£|usd)?\\s*([0-9][0-9.,\\s]*)\\s*([kmbKMB])?",
            Pattern.CASE_INSENSITIVE | Pattern.UNICODE_CASE
    );

    private static final Pattern SHOP_SELL_PATTERN = Pattern.compile(
            "(?:sell\\s*price|sell\\s*for|right[\\s\\-]*click.*?sell|sell|سعر\\s*البيع|للبيع|بيع)\\s*[:：\\-]?\\s*(?:\\$|€|£|usd)?\\s*([0-9][0-9.,\\s]*)\\s*([kmbKMB])?",
            Pattern.CASE_INSENSITIVE | Pattern.UNICODE_CASE
    );

    private static final Pattern CURRENCY_PATTERN = Pattern.compile(
            "(?:\\$\\s*([0-9][0-9.,]*)\\s*([kmbKMB])?)|(?:([0-9][0-9.,]*)\\s*([kmbKMB])?\\s*(?:coins?|coin|عملة|عملات|دولار))",
            Pattern.CASE_INSENSITIVE | Pattern.UNICODE_CASE
    );

    public record ShopPrices(double buyPrice, double sellPrice) {
        public boolean hasAny() {
            return buyPrice > 0 || sellPrice > 0;
        }
    }

    private AuctionLoreParser() {
    }

    public static boolean isAuctionScreenTitle(Component title) {
        if (title == null) return false;
        String normalized = stripFormatting(title.getString()).toLowerCase(Locale.ROOT);
        for (String keyword : AUCTION_TITLE_KEYWORDS) {
            if (normalized.contains(keyword)) return true;
        }
        return false;
    }

    public static boolean isShopScreenTitle(Component title) {
        if (title == null) return false;
        String normalized = stripFormatting(title.getString()).toLowerCase(Locale.ROOT);
        // Avoid misclassifying AH screens as /shop
        if (isAuctionScreenTitle(title)) return false;
        for (String keyword : SHOP_TITLE_KEYWORDS) {
            if (normalized.contains(keyword)) return true;
        }
        return false;
    }

    public static Optional<ShopPrices> parseShopPrices(ItemStack stack) {
        ItemLore lore = stack.get(DataComponents.LORE);
        if (lore == null) return Optional.empty();

        double buy = -1;
        double sell = -1;

        for (Component lineComponent : lore.lines()) {
            String line = stripFormatting(lineComponent.getString()).trim();
            if (line.isEmpty()) continue;

            if (buy <= 0) {
                Matcher mb = SHOP_BUY_PATTERN.matcher(line);
                if (mb.find()) {
                    buy = parseNumberWithSuffix(mb.group(1), mb.group(2));
                }
            }
            if (sell <= 0) {
                Matcher ms = SHOP_SELL_PATTERN.matcher(line);
                if (ms.find()) {
                    sell = parseNumberWithSuffix(ms.group(1), ms.group(2));
                }
            }
        }

        ShopPrices result = new ShopPrices(buy, sell);
        return result.hasAny() ? Optional.of(result) : Optional.empty();
    }

    public static OptionalDouble parsePrice(ItemStack stack) {
        ItemLore lore = stack.get(DataComponents.LORE);
        if (lore == null) return OptionalDouble.empty();

        for (Component lineComponent : lore.lines()) {
            String line = stripFormatting(lineComponent.getString()).trim();
            if (line.isEmpty()) continue;

            Matcher labeled = LABELED_PRICE_PATTERN.matcher(line);
            if (labeled.find()) {
                double parsed = parseNumberWithSuffix(labeled.group(1), labeled.group(2));
                if (parsed > 0) return OptionalDouble.of(parsed);
            }
        }

        for (Component lineComponent : lore.lines()) {
            String line = stripFormatting(lineComponent.getString()).trim();
            if (line.isEmpty() || looksLikeTimerOrPage(line)) continue;

            Matcher currency = CURRENCY_PATTERN.matcher(line);
            if (currency.find()) {
                String num = currency.group(1) != null ? currency.group(1) : currency.group(3);
                String suffix = currency.group(2) != null ? currency.group(2) : currency.group(4);
                double parsed = parseNumberWithSuffix(num, suffix);
                if (parsed > 0) return OptionalDouble.of(parsed);
            }
        }

        return OptionalDouble.empty();
    }

    private static boolean looksLikeTimerOrPage(String line) {
        String lower = line.toLowerCase(Locale.ROOT);
        return lower.contains("page") || lower.contains("صفحة")
                || lower.contains("expires") || lower.contains("ينتهي");
    }

    private static double parseNumberWithSuffix(String rawNumber, String suffix) {
        if (rawNumber == null || rawNumber.isBlank()) return -1;
        String cleaned = rawNumber.replace(" ", "").replace(",", "");
        if (cleaned.isEmpty()) return -1;

        try {
            double value = Double.parseDouble(cleaned);
            if (suffix != null && !suffix.isEmpty()) {
                switch (suffix.toLowerCase(Locale.ROOT)) {
                    case "k" -> value *= 1_000.0;
                    case "m" -> value *= 1_000_000.0;
                    case "b" -> value *= 1_000_000_000.0;
                    default -> {
                    }
                }
            }
            if (!Double.isFinite(value) || value <= 0 || value > 1e15) return -1;
            return value;
        } catch (NumberFormatException e) {
            return -1;
        }
    }

    public static String stripFormatting(String input) {
        if (input == null) return "";
        return COLOR_CODE_PATTERN.matcher(input).replaceAll("");
    }

    public static String formatCompact(double value) {
        if (value >= 1_000_000_000.0) {
            return String.format(Locale.ROOT, "$%.2fB", value / 1_000_000_000.0);
        }
        if (value >= 1_000_000.0) {
            return String.format(Locale.ROOT, "$%.2fM", value / 1_000_000.0);
        }
        if (value >= 1_000.0) {
            return String.format(Locale.ROOT, "$%.1fK", value / 1_000.0);
        }
        return String.format(Locale.ROOT, "$%.0f", value);
    }
}
