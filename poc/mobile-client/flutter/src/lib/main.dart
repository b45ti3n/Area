import 'package:flutter/material.dart';
import 'package:flutter/services.dart';

import 'data/fake_actions.dart';
import 'models/area_action.dart';
import 'widgets/action_card.dart';

void main() {
  runApp(const MainApp());
}

class MainApp extends StatelessWidget {
  const MainApp({super.key});

  @override
  Widget build(BuildContext context) {
    return MaterialApp(
      title: 'AREA POC',
      debugShowCheckedModeBanner: false,
      theme: ThemeData(
        colorSchemeSeed: const Color(0xFF2563EB),
        scaffoldBackgroundColor: const Color(0xFFF9FAFB),
      ),
      home: const ActionsScreen(),
    );
  }
}

class ActionsScreen extends StatefulWidget {
  const ActionsScreen({super.key});

  @override
  State<ActionsScreen> createState() => _ActionsScreenState();
}

class _ActionsScreenState extends State<ActionsScreen> {
  List<AreaAction> _actions = List.of(fakeActions);

  void _setStatus(String id, ActionStatus status) {
    setState(() {
      _actions = [
        for (final a in _actions) a.id == id ? a.copyWith(status: status) : a,
      ];
    });
  }

  @override
  Widget build(BuildContext context) {
    final runningCount = _actions.where((a) => a.isRunning).length;

    return AnnotatedRegion<SystemUiOverlayStyle>(
      value: SystemUiOverlayStyle.dark,
      child: Scaffold(
        body: SafeArea(
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              Padding(
                padding: const EdgeInsets.fromLTRB(16, 16, 16, 8),
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    const Text(
                      'Actions',
                      style: TextStyle(
                        fontSize: 28,
                        fontWeight: FontWeight.w700,
                        color: Color(0xFF111827),
                      ),
                    ),
                    const SizedBox(height: 2),
                    Text(
                      '$runningCount of ${_actions.length} running',
                      style: const TextStyle(
                        fontSize: 14,
                        color: Color(0xFF6B7280),
                      ),
                    ),
                  ],
                ),
              ),
              Expanded(
                child: ListView.separated(
                  padding: const EdgeInsets.all(16),
                  itemCount: _actions.length,
                  separatorBuilder: (_, _) => const SizedBox(height: 12),
                  itemBuilder: (context, index) {
                    final action = _actions[index];
                    return ActionCard(
                      action: action,
                      onStart: () =>
                          _setStatus(action.id, ActionStatus.running),
                      onStop: () => _setStatus(action.id, ActionStatus.stopped),
                    );
                  },
                ),
              ),
            ],
          ),
        ),
      ),
    );
  }
}
