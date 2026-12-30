package com.shulkerguard;

import com.shulkerguard.config.ShulkerGuardConfig;
import com.shulkerguard.data.ShulkerInspection;
import com.shulkerguard.hud.HeldShulkerHud;
import com.shulkerguard.market.AuctionLoreParser;
import com.shulkerguard.market.AuctionScanner;
import com.shulkerguard.market.PriceDatabase;
import com.shulkerguard.tooltip.ShulkerClientTooltipComponent;
import com.shulkerguard.tooltip.ShulkerTooltipData;
import net.fabricmc.api.ClientModInitializer;
import net.fabricmc.fabric.api.client.item.v1.ItemTooltipCallback;
import net.fabricmc.fabric.api.client.rendering.v1.ClientTooltipComponentCallback;
import net.minecraft.ChatFormatting;
import net.minecraft.network.chat.Component;
import net.minecraft.network.chat.contents.TranslatableContents;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;

import java.util.List;
import java.util.Locale;
import java.util.OptionalDouble;

public class ShulkerGuardClient implements ClientModInitializer {
    public static final String MOD_ID = "shulkerguard";
    public static final Logger LOGGER = LoggerFactory.getLogger(MOD_ID);

    @Override
    public void onInitializeClient() {
        ShulkerGuardConfig.load();
        PriceDatabase.load();

        // Register custom 9x3 grid renderer inside item tooltips
        ClientTooltipComponentCallback.EVENT.register(data -> {
            if (data instanceof ShulkerTooltipData shulkerData) {
                return new ShulkerClientTooltipComponent(shulkerData);
            }
            return null;
        });

        // Add shulker scam alerts AND auction price radar analysis to tooltips
        ItemTooltipCallback.EVENT.register((stack, context, type, lines) -> {
            ShulkerGuardConfig config = ShulkerGuardConfig.get();
            boolean ar = config.useArabicAlerts;

            if (ShulkerInspection.isShulkerBox(stack)) {
                appendShulkerInfo(stack, lines, config, ar);
            }

            if (config.enablePriceRadar) {
                appendPriceRadarInfo(stack, lines, config, ar);
            }
        });

        // Passively learn prices while the player browses /ah normally
        AuctionScanner.register();

        // Register held-shulker HUD for live preview outside Auction House without opening
        HeldShulkerHud.register();

        LOGGER.info("Shulker Guard v1.1.0 initialized for Minecraft 26.2 (Shulker Preview + Price Radar)");
    }

    private static void appendShulkerInfo(
            net.minecraft.world.item.ItemStack stack,
            List<Component> lines,
            ShulkerGuardConfig config,
            boolean ar
    ) {
        ShulkerInspection.InspectionResult result = ShulkerInspection.inspect(stack);

        if (config.hideVanillaSummaryLines && config.enableTooltipGrid) {
            lines.removeIf(line -> {
                if (line.getContents() instanceof TranslatableContents tc) {
                    String key = tc.getKey();
                    return key.startsWith("container.shulkerBox.")
                            || key.equals("item.container.item_count")
                            || key.equals("item.container.more_items");
                }
                return false;
            });
        }

        if (!result.hasContainerComponent()) {
            if (config.showEmptyNotice) {
                String msg = ar
                        ? "السيرفر لم يُرسل بيانات محتوى هذا الشالكر"
                        : "Server did not send container contents";
                lines.add(Component.literal(msg).withStyle(ChatFormatting.DARK_GRAY));
            }
            return;
        }

        if (config.enableScamAlerts && result.isSuspicious()) {
            switch (result.scamStatus()) {
                case JUNK_ONLY -> {
                    String msg = ar
                            ? "⚠ تحذير احتيال! الشالكر يحتوي على خردة فقط: " + result.summaryText()
                            : "⚠ SCAM WARNING! Contains junk only: " + result.summaryText();
                    lines.add(Component.literal(msg).withStyle(ChatFormatting.RED, ChatFormatting.BOLD));
                }
                case EMPTY -> {
                    String msg = ar
                            ? "⚠ تنبيه احتيال! الاسم مغري لكن الشالكر فارغ تماماً!"
                            : "⚠ WARNING! Label claims value but shulker is EMPTY!";
                    lines.add(Component.literal(msg).withStyle(ChatFormatting.RED, ChatFormatting.BOLD));
                }
                case LOW_VALUE_MISMATCH -> {
                    String msg = ar
                            ? "⚠ مشبوه! بالداخل " + result.totalItemCount() + " عنصر فقط: " + result.summaryText()
                            : "⚠ SUSPICIOUS! Only " + result.totalItemCount() + " item(s): " + result.summaryText();
                    lines.add(Component.literal(msg).withStyle(ChatFormatting.GOLD, ChatFormatting.BOLD));
                }
                default -> {
                }
            }
        }

        if (result.filledSlots() == 0) {
            if (config.showEmptyNotice && !result.isSuspicious()) {
                String msg = ar ? "شالكر فارغ (0/27)" : "Empty shulker box (0/27)";
                lines.add(Component.literal(msg).withStyle(ChatFormatting.GRAY));
            }
        } else {
            String msg = ar
                    ? "المحتوى الفعلي: " + result.filledSlots() + "/27 خانة"
                    + (result.summaryText().isEmpty() ? "" : " · " + result.summaryText())
                    : "Contents: " + result.filledSlots() + "/27 slots"
                    + (result.summaryText().isEmpty() ? "" : " · " + result.summaryText());
            lines.add(Component.literal(msg).withStyle(ChatFormatting.AQUA));
        }
    }

    private static void appendPriceRadarInfo(
            net.minecraft.world.item.ItemStack stack,
            List<Component> lines,
            ShulkerGuardConfig config,
            boolean ar
    ) {
        OptionalDouble priceOpt = AuctionLoreParser.parsePrice(stack);
        if (priceOpt.isEmpty()) {
            return;
        }

        double listedPrice = priceOpt.getAsDouble();
        PriceDatabase.PriceEvaluation eval = PriceDatabase.evaluate(stack, listedPrice);
        if (eval == null) {
            return;
        }

        if (eval.rating() == PriceDatabase.DealRating.LEARNING) {
            String msg = ar
                    ? "رادار الأسعار: جارٍ التعلّم (" + eval.totalSamples() + "/" + config.minSamplesBeforeRating + " عروض)"
                    : "Price Radar: Learning (" + eval.totalSamples() + "/" + config.minSamplesBeforeRating + " seen)";
            lines.add(Component.literal(msg).withStyle(ChatFormatting.DARK_AQUA));
            return;
        }

        String medianText = AuctionLoreParser.formatCompact(eval.medianPrice());
        String diffText = String.format(Locale.ROOT, "%+.0f%%", eval.diffPercent());

        String verdictText;
        ChatFormatting verdictColor;
        switch (eval.rating()) {
            case PROFIT_FLIP -> {
                double profit = eval.shopSellTotal() - eval.listedPrice();
                verdictText = ar
                        ? "ربح مضمون من البيع للشوب! (+" + AuctionLoreParser.formatCompact(profit) + ")"
                        : "GUARANTEED SHOP PROFIT! (+" + AuctionLoreParser.formatCompact(profit) + ")";
                verdictColor = ChatFormatting.GREEN;
            }
            case WORSE_THAN_SHOP -> {
                verdictText = ar
                        ? "أغلى من الشوب! اشترِ من /shop بـ " + AuctionLoreParser.formatCompact(eval.shopBuyTotal())
                        : "WORSE THAN SHOP! Buy in /shop for " + AuctionLoreParser.formatCompact(eval.shopBuyTotal());
                verdictColor = ChatFormatting.RED;
            }
            case STEAL_DEAL -> {
                verdictText = ar ? "صفقة لقطة!" : "STEAL DEAL!";
                verdictColor = ChatFormatting.GREEN;
            }
            case GOOD_DEAL -> {
                verdictText = ar ? "سعر ممتاز" : "Good Deal";
                verdictColor = ChatFormatting.DARK_GREEN;
            }
            case FAIR -> {
                verdictText = ar ? "سعر طبيعي" : "Fair Price";
                verdictColor = ChatFormatting.YELLOW;
            }
            case OVERPRICED -> {
                verdictText = ar ? "أغلى من الطبيعي" : "Overpriced";
                verdictColor = ChatFormatting.RED;
            }
            default -> {
                return;
            }
        }

        String mainLine;
        if (eval.rating() == PriceDatabase.DealRating.PROFIT_FLIP
                || eval.rating() == PriceDatabase.DealRating.WORSE_THAN_SHOP) {
            mainLine = (ar ? "مقارنة /shop: " : "/shop Check: ") + verdictText;
        } else {
            mainLine = ar
                    ? "تحليل السعر: " + verdictText + " (" + diffText + " · متوسط السيرفر " + medianText + ")"
                    : "Price Check: " + verdictText + " (" + diffText + " · avg " + medianText + ")";
        }
        lines.add(Component.literal(mainLine).withStyle(verdictColor, ChatFormatting.BOLD));

        if (eval.shopBuyTotal() > 0 || eval.shopSellTotal() > 0) {
            String shopInfo = ar
                    ? "أسعار /shop المحفوظة: شراء "
                    + (eval.shopBuyTotal() > 0 ? AuctionLoreParser.formatCompact(eval.shopBuyTotal()) : "—")
                    + " · بيع "
                    + (eval.shopSellTotal() > 0 ? AuctionLoreParser.formatCompact(eval.shopSellTotal()) : "—")
                    : "Saved /shop: Buy "
                    + (eval.shopBuyTotal() > 0 ? AuctionLoreParser.formatCompact(eval.shopBuyTotal()) : "—")
                    + " · Sell "
                    + (eval.shopSellTotal() > 0 ? AuctionLoreParser.formatCompact(eval.shopSellTotal()) : "—");
            lines.add(Component.literal(shopInfo).withStyle(ChatFormatting.AQUA));
        }

        if (config.showDailyTrend && eval.totalSamples() > 0) {
            String trendPart = "";
            if (eval.dailyTrendPercent() != null) {
                double t = eval.dailyTrendPercent();
                String arrow = t > 1.0 ? "↑" : (t < -1.0 ? "↓" : "→");
                trendPart = ar
                        ? " · اتجاه اليوم: " + arrow + String.format(Locale.ROOT, " %+.0f%%", t)
                        : " · Daily trend: " + arrow + String.format(Locale.ROOT, " %+.0f%%", t);
            }
            String meta = ar
                    ? "تم تعلّم " + eval.totalSamples() + " عرض خلال " + eval.daysTracked() + " يوم" + trendPart
                    : "Learned from " + eval.totalSamples() + " listings over " + eval.daysTracked() + " day(s)" + trendPart;
            lines.add(Component.literal(meta).withStyle(ChatFormatting.GRAY));
        }
    }
}
