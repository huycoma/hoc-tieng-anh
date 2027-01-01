// Tình huống thật có 3 mạng. Mỗi chặng có vài cách mở lời, mỗi lần chơi bốc một.
// Mỗi lượt: [người ta nói, nghĩa, câu đáp đúng, câu sai, câu sai].
export const MISSIONS = [
  {
    id: 'airport', icon: '✈️', vi: 'Kịp chuyến bay', who: '🧑‍✈️', win: 'Bạn lên máy bay kịp giờ!', lose: 'Lỡ chuyến bay mất rồi!',
    stages: [
      [
        ['Good morning. May I see your passport?', 'Chào buổi sáng. Cho tôi xem hộ chiếu?', 'Sure, here you are.', 'Yes, I am passport.', 'No, I see you.'],
        ['Hello. Where are you flying today?', 'Xin chào. Hôm nay bạn bay đi đâu?', "I'm flying to Singapore.", 'I am fly Singapore yesterday.', 'Singapore is flying me.'],
      ],
      [
        ['Do you have any bags to check in?', 'Bạn có hành lý ký gửi không?', 'Yes, just this one.', 'Yes, I check you.', 'Bag is very have.'],
        ['Your bag is three kilos overweight.', 'Hành lý của bạn quá 3 kg.', "I'll take some things out.", 'I am very weight.', 'Yes, three kilos me.'],
      ],
      [
        ['Would you like a window or an aisle seat?', 'Bạn muốn ngồi cạnh cửa sổ hay lối đi?', 'A window seat, please.', 'I like open the window.', 'Yes, I would.'],
        ['Did you pack your bag yourself?', 'Bạn tự đóng hành lý phải không?', 'Yes, I did.', 'Yes, I pack myself bag did.', 'No thank you, I am full.'],
      ],
      [
        ['Please take your laptop out of your bag.', 'Vui lòng lấy máy tính ra khỏi túi.', 'Okay, no problem.', 'Yes, I take off you.', 'My laptop is go out.'],
        ['Do you have any liquids with you?', 'Bạn có mang chất lỏng không?', 'Just a small bottle of water.', 'I am liquid.', 'Water is drinking me.'],
      ],
      [
        ['Your gate has changed to B12.', 'Cửa ra máy bay đổi sang B12.', 'Which way is gate B12?', 'Where is the B12 go?', 'I change the gate too.'],
        ['The flight is delayed by one hour.', 'Chuyến bay hoãn một tiếng.', "What's the new boarding time?", 'How old is the delay?', 'I delay you one hour.'],
      ],
      [
        ['Boarding pass, please.', 'Cho xin thẻ lên máy bay.', 'Here it is.', 'I boarding you.', 'Yes, I pass.'],
        ["This is the final call. Are you Ms. Mai?", 'Đây là lần gọi cuối. Chị là Mai phải không?', "Yes, that's me!", 'Yes, I am call.', 'No, Mai is final.'],
      ],
    ],
  },
  {
    id: 'dinner', icon: '🍜', vi: 'Gọi món ở nhà hàng', who: '🧑‍🍳', win: 'Bữa tối ngon tuyệt!', lose: 'Bếp đóng cửa, đói bụng về thôi!',
    stages: [
      [
        ['Good evening. Do you have a reservation?', 'Chào buổi tối. Bạn đã đặt bàn chưa?', 'Yes, under the name Mai.', 'Yes, I reserve you.', 'My name is reservation.'],
        ['How many people are in your party?', 'Nhóm mình mấy người?', 'A table for two, please.', 'We are party two tonight yes.', 'I have two years.'],
      ],
      [
        ['Can I get you something to drink?', 'Bạn uống gì ạ?', "I'll have a glass of orange juice.", 'I am drink orange.', 'Yes, you can drink.'],
        ['Still or sparkling water?', 'Nước lọc thường hay nước có ga?', 'Still water, please.', 'I am still here.', 'Water is spark me.'],
      ],
      [
        ['Are you ready to order?', 'Bạn gọi món được chưa?', 'Could we have a few more minutes?', 'I am already order you.', 'Ready is my food.'],
        ['What would you like to eat?', 'Bạn muốn ăn gì?', 'What do you recommend?', 'I like eat what you.', 'Yes, I would like.'],
      ],
      [
        ['How would you like your steak?', 'Bít tết bạn muốn chín mức nào?', 'Medium, please.', 'I like it very steak.', 'With my hands.'],
        ['Do you have any food allergies?', 'Bạn có dị ứng món gì không?', "I'm allergic to peanuts.", 'I am peanut allergy you have.', 'Yes, food is good.'],
      ],
      [
        ['Is everything all right with your meal?', 'Món ăn ổn cả chứ ạ?', "It's delicious, thank you.", 'I am delicious.', 'All right is my left.'],
        ["I'm sorry, we've run out of fish.", 'Xin lỗi, nhà hàng hết cá rồi.', "That's okay. I'll have the chicken.", 'I run out too.', 'Where did the fish run?'],
      ],
      [
        ['Would you like anything else?', 'Bạn dùng thêm gì không?', 'No, just the bill, please.', 'Else is not like me.', 'Yes, I am anything.'],
        ['How would you like to pay?', 'Bạn thanh toán bằng gì?', 'By card, please.', 'I pay you yesterday card.', 'With like, please.'],
      ],
    ],
  },
];
