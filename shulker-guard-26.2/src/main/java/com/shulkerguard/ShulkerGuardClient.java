package com.shulkerguard;

import com.shulkerguard.config.ShulkerGuardConfig;
import com.shulkerguard.data.ShulkerInspection;
import com.shulkerguard.hud.ContainerOverlayController;
import com.shulkerguard.hud.HeldShulkerHud;
import com.shulkerguard.tooltip.ShulkerClientTooltipComponent;
import com.shulkerguard.tooltip.ShulkerTooltipData;
import com.shulkerguard.util.ArabicTextFixer;
import net.fabricmc.api.ClientModInitializer;
import net.fabricmc.fabric.api.client.item.v1.ItemTooltipCallback;
import net.fabricmc.fabric.api.client.message.v1.ClientReceiveMessageEvents;
import net.fabricmc.fabric.api.client.rendering.v1.ClientTooltipComponentCallback;
import net.minecraft.ChatFormatting;
import net.minecraft.client.Minecraft;
import net.minecraft.network.chat.Component;
import net.minecraft.network.chat.contents.TranslatableContents;
import net.minecraft.world.item.ItemStack;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;

import java.util.List;

public class ShulkerGuardClient implements ClientModInitializer {
    public static final String MOD_ID = "shulkerguard";
    public static final Logger LOGGER = LoggerFactory.getLogger(MOD_ID);

    @Override
    public void onInitializeClient() {
        ShulkerGuardConfig.load();

        // Register custom 9x3 grid renderer inside shulker tooltips
        ClientTooltipComponentCallback.EVENT.register(data -> {
            if (data instanceof ShulkerTooltipData shulkerData) {
                return new ShulkerClientTooltipComponent(shulkerData);
            }
            return null;
        });

        // Fix reversed/disconnected Arabic in incoming server game messages and action bars
        ClientReceiveMessageEvents.MODIFY_GAME.register((message, overlay) ->
                ArabicTextFixer.fixComponentIfNeeded(message)
        );

        // Add shulker contents, gear inspector (enchants + durability), scam alerts, total item counter, and Arabic shaping
        ItemTooltipCallback.EVENT.register((stack, context, type, lines) -> {
            ShulkerGuardConfig config = ShulkerGuardConfig.get();
            boolean ar = config.useArabicAlerts;

            if (ShulkerInspection.isShulkerBox(stack)) {
                appendShulkerInfo(stack, lines, config, ar);
            } else if (config.enableItemCounter) {
                appendInventoryTotal(stack, stack, lines, ar, false);
            }

            if (ArabicTextFixer.shouldFixForCurrentClient()) {
                for (int i = 0; i < lines.size(); i++) {
                    lines.set(i, ArabicTextFixer.fixComponentIfNeeded(lines.get(i)));
                }
            }
        });

        // Register Shulker Finder search bar & dynamic slot badges inside containers
        ContainerOverlayController.register();

        // Register held-shulker HUD preview outside inventories without placing/opening
        HeldShulkerHud.register();

        LOGGER.info("Shulker Guard v2.3.0 initialized for Minecraft 26.2");
    }

    private static void appendShulkerInfo(
            ItemStack stack,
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
                case BROKEN_GEAR -> {
                    String msg = ar
                            ? "⚠ تحذير متانة! يحتوي على " + result.lowDurabilityCount() + " قطعة شبه مكسورة (≤20%)"
                            : "⚠ DURABILITY SCAM! Contains " + result.lowDurabilityCount() + " nearly broken item(s) (≤20%)";
                    lines.add(Component.literal(msg).withStyle(ChatFormatting.RED, ChatFormatting.BOLD));
                }
                default -> {
                }
            }
        }

        if (config.enableGearInspector) {
            if (result.lowDurabilityCount() > 0 && result.scamStatus() != ShulkerInspection.ScamStatus.BROKEN_GEAR) {
                String warn = ar
                        ? "تنبيه: " + result.lowDurabilityCount() + " قطعة متانتها منخفضة (≤20%)"
                        : "Note: " + result.lowDurabilityCount() + " item(s) have low durability (≤20%)";
                lines.add(Component.literal(warn).withStyle(ChatFormatting.GOLD));
            }
            if (!result.enchantSummary().isEmpty()) {
                String ench = (ar ? "التطويرات: " : "Enchants: ") + result.enchantSummary();
                lines.add(Component.literal(ench).withStyle(ChatFormatting.LIGHT_PURPLE));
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

        if (config.enableItemCounter && !result.topItem().isEmpty()) {
            appendInventoryTotal(stack, result.topItem(), lines, ar, true);
        }
    }

    private static void appendInventoryTotal(
            ItemStack hoveredStack,
            ItemStack targetItemStack,
            List<Component> lines,
            boolean ar,
            boolean isShulkerTopItem
    ) {
        Minecraft mc = Minecraft.getInstance();
        if (mc.player == null || targetItemStack.isEmpty()) {
            return;
        }
        int total = ShulkerInspection.countItemAcrossInventory(mc.player.getInventory(), targetItemStack.getItem());
        if (total <= 0) {
            return;
        }
        if (!isShulkerTopItem && total <= hoveredStack.getCount()) {
            return;
        }
        String itemName = targetItemStack.getHoverName().getString();
        String line = ar
                ? "إجمالي في الحقيبة والشالكرات: " + total + "× " + itemName
                : "Total in inventory + shulkers: " + total + "× " + itemName;
        lines.add(Component.literal(line).withStyle(ChatFormatting.GREEN));
    }
}
