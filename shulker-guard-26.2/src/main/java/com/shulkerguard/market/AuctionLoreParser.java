package com.shulkerguard.market;

import net.minecraft.core.component.DataComponents;
import net.minecraft.network.chat.Component;
import net.minecraft.world.item.ItemStack;
import net.minecraft.world.item.component.ItemLore;

import java.util.List;
import java.util.Locale;
import java.util.OptionalDouble;
import java.util.regex.Matcher;
import java.util.regex.Pattern;

public final class AuctionLoreParser {
    private static final List<String> AUCTION_TITLE_KEYWORDS = List.of(
            "auction", "ah", "market", "bidding", "bin",
            "مزاد", "المزاد", "سوق", "السوق", "عروض"
    );

    private static final Pattern COLOR_CODE_PATTERN = Pattern.compile("§[0-9a-fk-orx]", Pattern.CASE_INSENSITIVE);

    // Matches labeled prices such as "Price: $4,500,000", "السعر: 2.5m", "Cost: 500k coins"
    private static final Pattern LABELED_PRICE_PATTERN = Pattern.compile(
            "(?:price|cost|buy\\s*(?:it\\s*)?now|bin|bid|starting\\s*bid|total|السعر|سعر|التكلفة|شراء|مزايدة)\\s*[:：\\-]?\\s*(?:\\$|€|£|usd)?\\s*([0-9][0-9.,\\s]*)\\s*([kmbKMB])?",
            Pattern.CASE_INSENSITIVE | Pattern.UNICODE_CASE
    );

    // Fallback: standalone currency value like "$1,250,000" or "500k coins"
    private static final Pattern CURRENCY_PATTERN = Pattern.compile(
            "(?:\\$\\s*([0-9][0-9.,]*)\\s*([kmbKMB])?)|(?:([0-9][0-9.,]*)\\s*([kmbKMB])?\\s*(?:coins?|coin| عملة|عملات|دولار))",
            Pattern.CASE_INSENSITIVE | Pattern.UNICODE_CASE
    );

    private AuctionLoreParser() {
    }

    public static boolean isAuctionScreenTitle(Component title) {
        if (title == null) {
            return false;
        }
        String normalized = stripFormatting(title.getString()).toLowerCase(Locale.ROOT);
        for (String keyword : AUCTION_TITLE_KEYWORDS) {
            if (normalized.contains(keyword)) {
                return true;
            }
        }
        return false;
    }

    public static OptionalDouble parsePrice(ItemStack stack) {
        ItemLore lore = stack.get(DataComponents.LORE);
        if (lore == null) {
            return OptionalDouble.empty();
        }

        for (Component lineComponent : lore.lines()) {
            String line = stripFormatting(lineComponent.getString()).trim();
            if (line.isEmpty()) {
                continue;
            }

            Matcher labeled = LABELED_PRICE_PATTERN.matcher(line);
            if (labeled.find()) {
                double parsed = parseNumberWithSuffix(labeled.group(1), labeled.group(2));
                if (parsed > 0) {
                    return OptionalDouble.of(parsed);
                }
            }
        }

        for (Component lineComponent : lore.lines()) {
            String line = stripFormatting(lineComponent.getString()).trim();
            if (line.isEmpty() || looksLikeTimerOrPage(line)) {
                continue;
            }

            Matcher currency = CURRENCY_PATTERN.matcher(line);
            if (currency.find()) {
                String num = currency.group(1) != null ? currency.group(1) : currency.group(3);
                String suffix = currency.group(2) != null ? currency.group(2) : currency.group(4);
                double parsed = parseNumberWithSuffix(num, suffix);
                if (parsed > 0) {
                    return OptionalDouble.of(parsed);
                }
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
        if (rawNumber == null || rawNumber.isBlank()) {
            return -1;
        }
        String cleaned = rawNumber.replace(" ", "").replace(",", "");
        if (cleaned.isEmpty()) {
            return -1;
        }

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
            if (!Double.isFinite(value) || value <= 0 || value > 1e15) {
                return -1;
            }
            return value;
        } catch (NumberFormatException e) {
            return -1;
        }
    }

    public static String stripFormatting(String input) {
        if (input == null) {
            return "";
        }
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
